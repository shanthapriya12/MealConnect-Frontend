import { useEffect, useId, useRef, useState } from "react";
import { apiBlob, apiRequest } from "./api.js";

export function DemoOrganisationQrScanner() {
  const generatedId = useId().replaceAll(":", "-");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const scannerRef = useRef(null);

  useEffect(() => {
    let active = true;
    import("html5-qrcode").then(({ Html5QrcodeScanner }) => {
      if (!active) return;
      const scanner = new Html5QrcodeScanner(
        generatedId,
        { fps: 10, qrbox: { width: 220, height: 220 } },
        false
      );
      scanner.render((text) => {
        scanner.clear().catch(() => {});
        verify(text);
      }, () => {});
      scannerRef.current = scanner;
    }).catch(() => setError("Camera scanning is unavailable. Upload a QR image instead."));
    return () => {
      active = false;
      scannerRef.current?.clear().catch(() => {});
    };
  }, [generatedId]);

  const verify = async (payload) => {
    setError("");
    setResult(null);
    try {
      const response = await apiRequest("donations/scan-demo/", {
        method: "POST", body: { payload },
      });
      setResult(response);
    } catch (scanError) {
      setError(scanError.message || "Invalid demo QR code.");
    }
  };

  const scanFile = async (file) => {
    if (!file) return;
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const reader = new Html5Qrcode(generatedId);
      const payload = await reader.scanFile(file, true);
      await verify(payload);
      reader.clear().catch(() => {});
    } catch {
      setError("Could not read a QR code from that image.");
    }
  };

  return (
    <div className="demo-qr-scanner">
      <h4>Scan QR Code</h4>
      <div id={generatedId} />
      <label>Upload a QR image<input type="file" accept="image/*" onChange={(event) => scanFile(event.target.files?.[0])} /></label>
      {error && <p role="alert">{error}</p>}
      {result?.success && <div role="status"><b>Demo Scan Successful</b><p>Organisation: {result.scan_result.organisation}</p><p>Purpose: {result.scan_result.purpose}</p><p>Payment: {result.scan_result.payment_status}; verification: {result.scan_result.verification_status}.</p></div>}
    </div>
  );
}

export function DeliveryQrScanner({ onScan }) {
  const generatedId = useId().replaceAll(":", "-");
  const onScanRef = useRef(onScan);
  const [scanError, setScanError] = useState("");

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    let scanner;
    let active = true;
    let handlingScan = false;

    import("html5-qrcode")
      .then(({ Html5QrcodeScanner }) => {
        if (!active) return;
        scanner = new Html5QrcodeScanner(
          generatedId,
          { fps: 10, qrbox: { width: 240, height: 240 }, rememberLastUsedCamera: true },
          false
        );
        scanner.render((decodedText) => {
          if (handlingScan) return;
          handlingScan = true;
          Promise.resolve(onScanRef.current(decodedText))
            .then((verified) => {
              if (verified) scanner.clear().catch(() => {});
              else handlingScan = false;
            })
            .catch(() => {
              handlingScan = false;
              setScanError("Could not verify this QR code. Try scanning again.");
            });
        }, () => {});
      })
      .catch(() => setScanError("The QR scanner could not be loaded. Refresh and try again."));

    return () => {
      active = false;
      scanner?.clear().catch(() => {});
    };
  }, [generatedId]);

  return (
    <div className="delivery-qr-scanner">
      <h4>Scan receiver confirmation QR</h4>
      <div id={generatedId} />
      {scanError && <p role="alert">{scanError}</p>}
      <p>Allow camera access and scan the volunteer’s delivery QR code.</p>
    </div>
  );
}

export function VolunteerDeliveryQr({ deliveryId }) {
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => {
    if (imageUrl) URL.revokeObjectURL(imageUrl);
  }, [imageUrl]);

  const loadQr = async () => {
    setLoading(true);
    setError("");
    try {
      const image = await apiBlob(`deliveries/${deliveryId}/qr-code/`);
      setImageUrl(URL.createObjectURL(image));
    } catch (requestError) {
      setError(requestError.message || "Unable to load the delivery QR code.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="delivery-qr-code">
      <button className="btn btn-outline btn-full" type="button" onClick={loadQr} disabled={loading}>
        {loading ? "Loading QR code…" : imageUrl ? "Refresh receiver QR code" : "Show receiver QR code"}
      </button>
      {imageUrl && <img src={imageUrl} alt="Signed delivery confirmation QR code" />}
      {error && <p role="alert">{error}</p>}
      <small>The receiver scans this code to confirm delivery. QR codes expire after 10 minutes.</small>
    </div>
  );
}
