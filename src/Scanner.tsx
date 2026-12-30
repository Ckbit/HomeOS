import { useState, useRef, useEffect } from "react";
export default function Scanner({ lookup }: { lookup: (s: string) => void }) {
  const [scanning, set] = useState(false),
    ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!scanning) return;
    let stopped = false,
      media: MediaStream | undefined,
      timer: number;
    async function start() {
      try {
        const qr = (await import("jsqr")).default;
        if (stopped) return;
        media = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
        });
        if (stopped) {
          media.getTracks().forEach((t) => t.stop());
          return;
        }
        const video = ref.current!;
        video.srcObject = media;
        await video.play();
        const canvas = document.createElement("canvas"),
          ctx = canvas.getContext("2d", { willReadFrequently: true })!;
        function frame() {
          if (stopped) return;
          if (video.videoWidth) {
            canvas.width = Math.min(900, video.videoWidth);
            canvas.height =
              (canvas.width * video.videoHeight) / video.videoWidth;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            let code = qr(
              ctx.getImageData(0, 0, canvas.width, canvas.height).data,
              canvas.width,
              canvas.height,
            );
            if (code) {
              set(false);
              lookup(code.data);
              return;
            }
          }
          timer = window.setTimeout(frame, 320);
        }
        frame();
      } catch {
        if (!stopped) {
          set(false);
          alert("Câmera indisponível. Envie uma foto ou informe o ID.");
        }
      }
    }
    start();
    return () => {
      stopped = true;
      clearTimeout(timer);
      media?.getTracks().forEach((t) => t.stop());
    };
  }, [scanning]);
  return (
    <>
      <button onClick={() => set(!scanning)}>
        {scanning ? "Fechar câmera" : "Abrir câmera"}
      </button>
      {scanning && <video ref={ref} muted playsInline width="100%" />}
    </>
  );
}
