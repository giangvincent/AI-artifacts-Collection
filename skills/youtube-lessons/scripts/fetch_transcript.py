#!/usr/bin/env python3
"""Extract the full transcript of a YouTube video.

Usage: fetch_transcript.py <video-id-or-url> <output-prefix>

Writes <output-prefix>.txt (one segment per line) and
<output-prefix>-para.txt (readable paragraph lines). Tries
youtube-transcript-api first, then yt-dlp captions as fallback.
"""
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path


def video_id(arg):
    arg = arg.strip()
    m = re.search(r'(?:v=|youtu\.be/|shorts/|embed/)([A-Za-z0-9_-]{11})', arg)
    if m:
        return m.group(1)
    if re.fullmatch(r'[A-Za-z0-9_-]{11}', arg):
        return arg
    sys.exit(f'not a YouTube id/URL: {arg}')


def via_api(vid):
    from youtube_transcript_api import YouTubeTranscriptApi
    try:
        t = YouTubeTranscriptApi().fetch(vid, languages=['en'])
        return [s.text for s in t]
    except AttributeError:  # older library versions
        t = YouTubeTranscriptApi.get_transcript(vid, languages=['en'])
        return [s['text'] for s in t]


def via_ytdlp(vid):
    if not shutil.which('yt-dlp'):
        sys.exit('no youtube-transcript-api and no yt-dlp available')
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(
            ['yt-dlp', '--skip-download', '--write-auto-sub', '--write-subs',
             '--sub-langs', 'en.*', '--sub-format', 'vtt/srt/best',
             '-o', f'{d}/cap', f'https://www.youtube.com/watch?v={vid}'],
            check=True, capture_output=True)
        files = sorted(Path(d).glob('cap*.vtt')) or sorted(Path(d).glob('cap*.srt'))
        if not files:
            sys.exit('yt-dlp found no caption files')
        lines = []
        for line in files[0].read_text().splitlines():
            s = line.strip()
            if not s or '-->' in s or s.startswith(('WEBVTT', 'Kind:', 'Language:', 'NOTE')):
                continue
            if re.fullmatch(r'\d+', s) or '<' in s:
                continue
            lines.append(s)
        return lines


def paragraphize(text, out):
    """Chunk into readable paragraph lines (sentence-aware, ~40-60 words)."""
    lines, buf = [], []
    for w in text.split():
        buf.append(w)
        if (len(buf) >= 40 and w.endswith(('.', '?', '!', ':'))) or len(buf) >= 60:
            lines.append(' '.join(buf))
            buf = []
    if buf:
        lines.append(' '.join(buf))
    out.write_text('\n'.join(lines))


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    vid = video_id(sys.argv[1])
    prefix = sys.argv[2].rstrip('/')
    try:
        segs = via_api(vid)
        src = 'youtube-transcript-api'
    except Exception as e:
        print(f'api failed ({type(e).__name__}: {e}); trying yt-dlp', file=sys.stderr)
        segs = via_ytdlp(vid)
        src = 'yt-dlp'
    Path(prefix).parent.mkdir(parents=True, exist_ok=True)
    Path(prefix + '.txt').write_text('\n'.join(segs))
    paragraphize(' '.join(segs), Path(prefix + '-para.txt'))
    print(f'{src}: {len(segs)} segments -> {prefix}.txt + {prefix}-para.txt')


if __name__ == '__main__':
    main()
