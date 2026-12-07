package main

import (
"encoding/binary"
"fmt"
"math"
"os"
"os/exec"
"runtime"
"strconv"
"sync"
"time"
)

// Subanillo Racional Exacto P33 (33 Runas Futhorc)
var P33 = [33]uint32{
2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53,
59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113, 127, 131, 137,
}

var RunesP33 = [33]rune{
'ᚠ', 'ᚢ', 'ᚦ', 'ᚩ', 'ᚱ', 'ᚳ', 'ᚷ', 'ᚹ', 'ᚻ', 'ᚾ', 'ᛁ', 'ᛄ', 'ᛇ', 'ᛈ', 'ᛉ', 'ᛋ',
'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ', 'ᛚ', 'ᛝ', 'ᛟ', 'ᛞ', 'ᚪ', 'ᚫ', 'ᚣ', 'ᛡ', 'ᛠ', 'ᛢ', 'ᛣ', 'ᛤ', 'ᛥ',
}

const (
ResonanceSeal uint64  = 0x7FEE26DBFF29
BaseFreqF0    float64 = 261.6256
WeberKappa    float64 = 0.045
ConstG        float64 = 3.14159
ConstEta      float64 = 0.00008029
OpticA        float64 = 1.458
OpticB        float64 = 0.00354
OpticC        float64 = 0.00005
)

// DeltaR calcula el decimal racional exacto en [1, 2) para cada primo P33
func DeltaR(p uint32) float64 {
pow2 := math.Pow(2, math.Floor(math.Log2(float64(p))))
return float64(p) / pow2
}

// SpectrumNmToRGB convierte longitud de onda (nm) a color lineal RGB
func SpectrumNmToRGB(nm float64) (float64, float64, float64) {
var r, g, b float64
switch {
case nm >= 380 && nm < 440:
r, g, b = -(nm-440)/(440-380), 0.0, 1.0
case nm >= 440 && nm < 490:
r, g, b = 0.0, (nm-440)/(490-440), 1.0
case nm >= 490 && nm < 510:
r, g, b = 0.0, 1.0, -(nm-510)/(510-490)
case nm >= 510 && nm < 580:
r, g, b = (nm-510)/(580-510), 1.0, 0.0
case nm >= 580 && nm < 645:
r, g, b = 1.0, -(nm-645)/(645-580), 0.0
default:
r, g, b = 1.0, 0.0, 0.0
}
return r, g, b
}

// EvalUnifiedOmegaCircuit resuelve la ecuación única Omega(k, t) para cada píxel k = y*W + x
func EvalUnifiedOmegaCircuit(buf []byte, w, h int, t float64, seal uint64) {
if seal != ResonanceSeal {
return // Banda de valencia inerte sin sello de resonancia
}

for y := 0; y < h; y++ {
ny := (float64(h-1-y)*2.0 - float64(h)) / float64(h)
if math.Abs(ny) > 0.88 {
row := y * w * 4
for x := 0; x < w*4; x += 4 {
buf[row+x], buf[row+x+1], buf[row+x+2], buf[row+x+3] = 0, 0, 0, 255
}
continue
}

for x := 0; x < w; x++ {
k := y*w + x
r := k % 33
pR := P33[r]
delta := DeltaR(pR)

nx := (float64(x)*2.0 - float64(w)) / float64(h)

// Envolvente mecánica continua + purga entrópica
eps := math.Sin(nx*delta*3.0+t*2.0) * math.Cos(ny*delta*3.0-t*1.7)
deps := math.Cos(nx*delta*3.0+t*2.0) * 2.0
ampK := ConstG*eps + ConstEta*deps

// Índice óptico y frecuencia sonora unificados
d2 := delta * delta
nOptic := OpticA + (OpticB / d2) + (OpticC / (d2 * d2))
freqK := BaseFreqF0 * delta

// Campo espacial continuo (Materia + Onda)
phiField := math.Hypot(nx, ny) - (0.48 + 0.14*math.Sin(math.Atan2(ny, nx)*float64(r%7+2)+t*2.2))
phaseK := (2.0 * math.Pi * nOptic * phiField) - (2.0 * math.Pi * freqK * 0.015 * t)

omegaRe := ampK * math.Cos(phaseK)
lambdaNm := 700.0 - (300.0 * (delta - 1.0))
cR, cG, cB := SpectrumNmToRGB(lambdaNm)

intensity := math.Min(1.0, math.Abs(omegaRe)*0.45)
if phiField <= 0 {
intensity = math.Min(1.0, 0.35+math.Abs(omegaRe)*0.55)
}

idx := k * 4
buf[idx+0] = uint8(math.Pow(cR*intensity, 0.4545) * 255)
buf[idx+1] = uint8(math.Pow(cG*intensity, 0.4545) * 255)
buf[idx+2] = uint8(math.Pow(cB*intensity, 0.4545) * 255)
buf[idx+3] = 255
}
}
}

// SynthesizeOmegaAudioWav genera la pista sonora sincronizada con Omega(k, t) en +t y -t
func SynthesizeOmegaAudioWav(path string, halfSec float64) error {
const sr = 44100
halfSamples := int(halfSec * sr)
totalSamples := halfSamples * 2
pcm := make([]float64, totalSamples)

var phase float64
const twoPi = 2.0 * math.Pi
stepSamples := halfSamples / 33

cursor := 0
for _, dir := range []int{1, -1} {
for s := 0; s < halfSamples; s++ {
pos := s
if dir == -1 {
pos = (halfSamples - 1) - s
}
rIdx := pos / stepSamples
if rIdx >= 33 {
rIdx = 32
}
freq := BaseFreqF0 * DeltaR(P33[rIdx])
phase += (twoPi * freq) / sr
if phase > twoPi {
phase -= twoPi
}
env := 0.5 * (1.0 - math.Cos(twoPi*float64(pos%stepSamples)/float64(stepSamples)))
pcm[cursor] = math.Sin(phase) * env * 0.55
cursor++
}
}

dataBytes := totalSamples * 2
wav := make([]byte, 44+dataBytes)
copy(wav[0:4], "RIFF")
binary.LittleEndian.PutUint32(wav[4:8], uint32(36+dataBytes))
copy(wav[8:12], "WAVEfmt ")
binary.LittleEndian.PutUint32(wav[16:20], 16)
binary.LittleEndian.PutUint16(wav[20:22], 1)
binary.LittleEndian.PutUint16(wav[22:24], 1)
binary.LittleEndian.PutUint32(wav[24:28], sr)
binary.LittleEndian.PutUint32(wav[28:32], sr*2)
binary.LittleEndian.PutUint16(wav[32:34], 2)
binary.LittleEndian.PutUint16(wav[34:36], 16)
copy(wav[36:40], "data")
binary.LittleEndian.PutUint32(wav[40:44], uint32(dataBytes))

for i, v := range pcm {
binary.LittleEndian.PutUint16(wav[44+i*2:44+i*2+2], uint16(int16(v*32767.0)))
}
return os.WriteFile(path, wav, 0644)
}

func main() {
t0 := time.Now()
fmt.Println("=== HELIX / GALDR TV :: MOTOR NATIVO UNIFICADO OMEGA(k, t) ===")
fmt.Println("Runa | Primo | Delta_R  | Frecuencia (Hz) | Lambda (nm)")
for i := 0; i < 33; i++ {
d := DeltaR(P33[i])
hz := BaseFreqF0 * d
nm := 700.0 - 300.0*(d-1.0)
fmt.Printf("  %c  |  %-3d  | %.6f |    %8.4f     |   %6.2f\n", RunesP33[i], P33[i], d, hz, nm)
}

const width, height, fps = 960, 402, 24
const halfSec = 5.0
halfFrames := int(halfSec * fps)
totalFrames := halfFrames * 2

wavFile := "output/omega_audio_p33.wav"
mp4File := "output/galdr_tv_omega_native.mp4"
if err := SynthesizeOmegaAudioWav(wavFile, halfSec); err != nil {
fmt.Println("Error audio:", err)
return
}

cmd := exec.Command("ffmpeg",
"-y", "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgba",
"-s", fmt.Sprintf("%dx%d", width, height), "-r", strconv.Itoa(fps),
"-i", "-", "-i", wavFile,
"-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17",
"-c:a", "aac", "-b:a", "192k", "-shortest", mp4File,
)
stdin, err := cmd.StdinPipe()
if err != nil {
fmt.Println("FFmpeg no detectado en PATH:", err)
return
}
if err := cmd.Start(); err != nil {
fmt.Println("Error iniciando FFmpeg:", err)
return
}

workers := runtime.NumCPU()
batch := make([][]byte, workers)
for i := range batch {
batch[i] = make([]byte, width*height*4)
}

for base := 0; base < totalFrames; base += workers {
count := workers
if base+count > totalFrames {
count = totalFrames - base
}
var wg sync.WaitGroup
wg.Add(count)
for wIdx := 0; wIdx < count; wIdx++ {
fGlobal := base + wIdx
go func(slot, f int) {
defer wg.Done()
logicalF := f
if f >= halfFrames {
logicalF = (totalFrames - 1) - f
}
t := float64(logicalF) / float64(fps)
EvalUnifiedOmegaCircuit(batch[slot], width, height, t, ResonanceSeal)
}(wIdx, fGlobal)
}
wg.Wait()
for wIdx := 0; wIdx < count; wIdx++ {
_, _ = stdin.Write(batch[wIdx])
}
}

_ = stdin.Close()
_ = cmd.Wait()
_ = os.Remove(wavFile)
fmt.Printf("\n[SELLADO en %v] Tabla P33 impresa y video nativo generado: %s\n", time.Since(t0), mp4File)
}
