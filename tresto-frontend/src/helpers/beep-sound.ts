// دالة لتوليد صوت تنبيه بسيط (Beep)
export const playBeep = (frequency = 800, duration = 100, volume = 0.1) => {
  // التأكد من أن الكود يعمل داخل المتصفح وليس على السيرفر
  if (typeof window === "undefined") return;

  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new AudioContext();

    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = "sine"; // نوع الموجة لصوت ناعم ومقبول
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);

    // التحكم بالصوت وتجنب حدوث صوت مزعج عند البداية والنهاية
    gainNode.gain.setValueAtTime(volume, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration / 1000);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration / 1000);
  } catch (error) {
    console.error("Error playing sound:", error);
  }
};