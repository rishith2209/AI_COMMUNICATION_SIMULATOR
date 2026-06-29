/**
 * services/whisperService.js — Speech-to-text transcription using Whisper CLI.
 *
 * Whisper is run as a child process:
 *   whisper <audio_file> --model base --output_format txt --output_dir <dir>
 *
 * Prerequisites:
 *   pip install -U openai-whisper
 *   # Also requires ffmpeg: https://ffmpeg.org/download.html
 *
 * The audio file is saved by multer middleware, transcribed, then cleaned up.
 */

const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');
const { promisify } = require('util');

const execAsync = promisify(exec);

/**
 * transcribeAudio — runs Whisper CLI on the given audio file and returns the text.
 *
 * @param {string} audioFilePath - Absolute path to the uploaded audio file.
 * @returns {Promise<string>} - Transcribed text.
 */
const transcribeAudio = async (audioFilePath) => {
  const outputDir = path.dirname(audioFilePath);
  const baseName = path.basename(audioFilePath, path.extname(audioFilePath));

  const whisperCmd = process.env.WHISPER_CLI_PATH || 'whisper';

  // Build the Whisper command
  // --model base  → fastest, decent accuracy (options: tiny, base, small, medium, large)
  // --output_format txt  → only generate the text file
  const command = `${whisperCmd} "${audioFilePath}" --model base --output_format txt --output_dir "${outputDir}"`;

  console.log('[WhisperService] Running:', command);

  try {
    const { stdout, stderr } = await execAsync(command, { timeout: 120000 });
    if (stderr) console.warn('[WhisperService] stderr:', stderr);

    // Whisper writes: <baseName>.txt in the outputDir
    const txtPath = path.join(outputDir, `${baseName}.txt`);

    if (!fs.existsSync(txtPath)) {
      throw new Error('Whisper did not produce a transcript file.');
    }

    const transcript = fs.readFileSync(txtPath, 'utf-8').trim();

    // Cleanup both audio and transcript files
    fs.unlinkSync(audioFilePath);
    fs.unlinkSync(txtPath);

    return transcript;
  } catch (err) {
    // Clean up audio on failure too
    if (fs.existsSync(audioFilePath)) fs.unlinkSync(audioFilePath);
    console.error('[WhisperService] Error:', err.message);
    throw new Error('Transcription failed. Check Whisper & FFmpeg installation.');
  }
};

module.exports = { transcribeAudio };
