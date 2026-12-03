import React, { useEffect, useMemo } from "react";

const PaymentQrField = ({ file, existingUrl = "", onChange, onRemove }) => {
  const previewUrl = useMemo(
    () => (file instanceof File ? URL.createObjectURL(file) : ""),
    [file]
  );

  useEffect(() => {
    if (!previewUrl) return undefined;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const activePreview = previewUrl || existingUrl;

  return (
    <div className="md:col-span-2">
      <label className="block text-[10px] font-bold uppercase tracking-widest mb-1.5 opacity-60">
        Patient Payment QR Code (UPI / GPay / PhonePe)
      </label>
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-3 rounded border border-black/10 bg-black/[0.02]">
        {activePreview && (
          <a
            href={activePreview}
            target="_blank"
            rel="noreferrer"
            className="w-20 h-20 rounded border border-black/15 bg-white p-1 shrink-0 overflow-hidden block"
            title="Open Payment QR"
          >
            <img
              src={activePreview}
              alt="Payment QR"
              className="w-full h-full object-contain"
            />
          </a>
        )}
        <div className="flex-1 min-w-0">
          {existingUrl && !file && (
            <a
              href={existingUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] text-blue-600 font-bold underline block mb-1.5"
            >
              View Current Payment QR
            </a>
          )}
          <input
            type="file"
            name="paymentQr"
            accept="image/*"
            onChange={(e) => onChange(e.target.files[0] || null)}
            className="text-xs block w-full file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-[10px] file:font-bold file:bg-black/10 hover:file:bg-black/20 file:cursor-pointer"
          />
          {file && (
            <div className="text-[10px] text-green-700 flex items-center justify-between mt-1.5 font-semibold bg-green-50 p-1.5 rounded border border-green-200">
              <span className="truncate">
                ✓ {file.name} ({(file.size / 1024).toFixed(1)} KB)
              </span>
              <button
                type="button"
                onClick={onRemove}
                className="text-red-500 text-xs font-bold hover:text-red-700 ml-2 shrink-0"
              >
                ✕ Remove
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentQrField;
