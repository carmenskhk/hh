import React, { useState, useRef, useCallback } from 'react';

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [progress, setProgress] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndSetFile = (f: File) => {
    setError(''); setTranscription('');
    if (!f.type.startsWith('audio/') && !f.type.startsWith('video/')) {
      setError('請上傳音訊或影片檔案（MP3、WAV、MP4、MOV 等）'); return;
    }
    if (f.size > 20 * 1024 * 1024) { setError('檔案大小不能超過 20MB'); return; }
    setFile(f);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) validateAndSetFile(f);
  }, []);

  const fileToBase64 = (f: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(f);
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = reject;
    });

  const handleTranscribe = async () => {
    if (!file) return;
    setIsTranscribing(true); setError(''); setTranscription(''); setProgress('讀取檔案中...');
    try {
      const base64Data = await fileToBase64(file);
      setProgress('AI 轉錄中，請稍候...');
      const response = await fetch('/api/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mimeType: file.type, base64Data }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || `伺服器錯誤 ${response.status}`);
      if (data.text) setTranscription(data.text);
      else setError('轉錄失敗，請再試。');
    } catch (err: any) {
      setError(err.message || '轉錄過程中發生錯誤');
    } finally {
      setIsTranscribing(false); setProgress('');
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(transcription);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  const s = {
    page: { minHeight: '100vh', background: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)', fontFamily: "'Noto Sans HK', sans-serif", color: '#fff', padding: '2rem 1rem' },
    wrap: { maxWidth: 680, margin: '0 auto' },
    badge: { display: 'inline-block', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 999, padding: '0.35rem 1rem', fontSize: '0.75rem', letterSpacing: '0.15em', marginBottom: '1rem', color: '#a78bfa', textTransform: 'uppercase' as const },
    h1: { fontSize: 'clamp(1.8rem, 5vw, 2.6rem)', fontWeight: 700, margin: '0 0 0.5rem', background: 'linear-gradient(90deg, #e879f9, #818cf8, #38bdf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', lineHeight: 1.2 },
    sub: { color: 'rgba(255,255,255,0.5)', fontSize: '0.95rem', margin: 0 },
    dropzone: (drag: boolean, hasFile: boolean) => ({ border: `2px dashed ${drag ? '#818cf8' : hasFile ? '#34d399' : 'rgba(255,255,255,0.2)'}`, borderRadius: 20, padding: '2.5rem 2rem', textAlign: 'center' as const, background: drag ? 'rgba(129,140,248,0.1)' : hasFile ? 'rgba(52,211,153,0.06)' : 'rgba(255,255,255,0.04)', cursor: hasFile ? 'default' : 'pointer', transition: 'all 0.2s ease', marginBottom: '1.25rem' }),
    btn: (active: boolean) => ({ width: '100%', padding: '1rem', borderRadius: 14, border: 'none', background: active ? 'rgba(129,140,248,0.3)' : 'linear-gradient(135deg, #818cf8, #e879f9)', color: '#fff', fontWeight: 700, fontSize: '1.05rem', cursor: active ? 'not-allowed' : 'pointer', transition: 'all 0.2s', marginBottom: '1.5rem', fontFamily: 'inherit' }),
    err: { background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', borderRadius: 12, padding: '0.9rem 1.2rem', marginBottom: '1.25rem', color: '#fca5a5', fontSize: '0.9rem' },
    resultWrap: { background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 20, overflow: 'hidden' },
    resultHead: { padding: '1rem 1.25rem', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
    copyBtn: (c: boolean) => ({ background: c ? 'rgba(52,211,153,0.2)' : 'rgba(255,255,255,0.1)', border: '1px solid ' + (c ? 'rgba(52,211,153,0.4)' : 'rgba(255,255,255,0.15)'), borderRadius: 8, color: c ? '#34d399' : '#fff', padding: '0.35rem 0.85rem', cursor: 'pointer', fontSize: '0.8rem', fontFamily: 'inherit', transition: 'all 0.2s' }),
  };

  return (
    <div style={s.page}>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+HK:wght@400;500;700&display=swap" rel="stylesheet" />
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      <div style={s.wrap}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={s.badge}>AI 語音轉文字</div>
          <h1 style={s.h1}>廣東話逐字稿轉錄</h1>
          <p style={s.sub}>上傳錄音或影片，自動生成廣東話逐字稿</p>
        </div>

        <div onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }} onDragLeave={() => setIsDragging(false)} onDrop={handleDrop} onClick={() => !file && fileInputRef.current?.click()} style={s.dropzone(isDragging, !!file)}>
          <input type="file" ref={fileInputRef} onChange={(e) => e.target.files?.[0] && validateAndSetFile(e.target.files[0])} accept="audio/*,video/*" style={{ display: 'none' }} />
          {!file ? (<>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎙️</div>
            <p style={{ fontWeight: 600, marginBottom: '0.4rem' }}>點擊或拖曳檔案至此</p>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem', margin: 0 }}>支援 MP3、WAV、M4A、MP4、MOV（最大 20MB）</p>
          </>) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '2rem' }}>{file.type.startsWith('video/') ? '🎬' : '🎵'}</span>
              <div style={{ textAlign: 'left', flex: 1, minWidth: 0 }}>
                <p style={{ fontWeight: 600, margin: '0 0 0.2rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</p>
                <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.85rem', margin: 0 }}>{(file.size / 1024 / 1024).toFixed(2)} MB</p>
              </div>
              <button onClick={(e) => { e.stopPropagation(); setFile(null); setTranscription(''); setError(''); if (fileInputRef.current) fileInputRef.current.value = ''; }} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 8, color: '#fff', padding: '0.3rem 0.7rem', cursor: 'pointer', fontSize: '0.8rem', flexShrink: 0 }}>重選</button>
            </div>
          )}
        </div>

        {error && <div style={s.err}>⚠️ {error}</div>}

        {file && (
          <button onClick={handleTranscribe} disabled={isTranscribing} style={s.btn(isTranscribing)}>
            {isTranscribing
              ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem' }}><span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⏳</span>{progress || '轉錄中...'}</span>
              : '🚀 開始轉錄'}
          </button>
        )}

        {transcription && (
          <div style={s.resultWrap}>
            <div style={s.resultHead}>
              <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>✅ 轉錄結果</span>
              <button onClick={handleCopy} style={s.copyBtn(copied)}>{copied ? '✓ 已複製' : '複製'}</button>
            </div>
            <div style={{ padding: '1.5rem 1.25rem' }}>
              {transcription.split('\n').map((line, i) => (
                <p key={i} style={{ margin: '0 0 0.6rem', color: 'rgba(255,255,255,0.85)', lineHeight: 1.8, fontSize: '1rem', minHeight: '1rem' }}>{line}</p>
              ))}
            </div>
          </div>
        )}

        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.2)', fontSize: '0.75rem', marginTop: '2rem' }}>由 Gemini 2.0 Flash 驅動 · 廣東話語音識別</p>
      </div>
    </div>
  );
}
