type SnapCallbacks = {
  onSuccess: () => void;
  onPending: () => void;
  onError: () => void;
  onClose: () => void;
};
type SnapWindow = Window & { snap?: { pay: (token: string, callbacks: SnapCallbacks) => void } };
let loading: Promise<void> | null = null;

export async function openMidtransPopup(token: string, clientKey: string, scriptUrl: string, callbacks: SnapCallbacks) {
  if (!["https://app.midtrans.com/snap/snap.js", "https://app.sandbox.midtrans.com/snap/snap.js"].includes(scriptUrl) || !token || !clientKey) {
    throw new Error("Konfigurasi popup Midtrans tidak valid.");
  }
  const browser = window as SnapWindow;
  if (!browser.snap) {
    if (!loading) loading = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = scriptUrl;
      script.dataset.clientKey = clientKey;
      script.async = true;
      const timer = window.setTimeout(() => fail(), 20000);
      function fail() {
        clearTimeout(timer);
        script.remove();
        loading = null;
        reject(new Error("Popup Midtrans gagal dimuat. Periksa koneksi atau pemblokir iklan, lalu coba lagi."));
      }
      script.onload = () => { clearTimeout(timer); if (browser.snap) resolve(); else fail(); };
      script.onerror = fail;
      document.head.appendChild(script);
    });
    await loading;
  }
  if (!browser.snap) throw new Error("Popup pembayaran belum siap.");
  browser.snap.pay(token, callbacks);
}
