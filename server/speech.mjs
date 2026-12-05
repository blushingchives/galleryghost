import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const windowsScript = `
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$voice = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
  $format = [System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(
    24000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen,
    [System.Speech.AudioFormat.AudioChannel]::Mono)
  $voice.SetOutputToWaveFile($env:MUSEUM_TTS_OUTPUT, $format)
  $content = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String([Console]::In.ReadToEnd()))
  $voice.Speak($content)
  $voice.SetOutputToNull()
} finally { $voice.Dispose() }
`;

export async function synthesizeSpeech(text, provider) {
  const directory = await mkdtemp(join(tmpdir(), "museum-voice-"));
  const file = join(directory, "answer.wav");
  try {
    const windows = provider === "windows";
    if (!windows && provider !== "espeak") throw new Error("TTS unavailable");
    const executable = windows ? "powershell.exe" : "espeak-ng";
    const args = windows
      ? ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(windowsScript, "utf16le").toString("base64")]
      : ["--stdin", "-w", file];
    await new Promise((resolve, reject) => {
      const child = spawn(executable, args, {
        windowsHide: true, stdio: ["pipe", "ignore", "ignore"],
        env: {...process.env, MUSEUM_TTS_OUTPUT: file},
        signal: AbortSignal.timeout(9000),
      });
      child.once("error", reject);
      child.once("close", code => code === 0 ? resolve() : reject(new Error("Speech synthesis failed")));
      child.stdin.on("error", reject);
      child.stdin.end(windows ? Buffer.from(text, "utf8").toString("base64") : text);
    });
    const audio = await readFile(file);
    if (audio.length < 44 || audio.toString("ascii", 0, 4) !== "RIFF" || audio.toString("ascii", 8, 12) !== "WAVE") {
      throw new Error("Invalid synthesized WAV");
    }
    return audio;
  } finally {
    await rm(directory, {recursive: true, force: true});
  }
}
