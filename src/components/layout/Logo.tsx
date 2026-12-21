/** Biểu trưng tạm. Thay bằng logo được Ban tổ chức phê duyệt. */
export function Logo({ className = "size-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M24 3 43 10v13c0 11-8 18-19 22C13 41 5 34 5 23V10Z" fill="#f2c14e" />
      <path d="M12 16c5-2 9-1 12 2 3-3 7-4 12-2v16c-5-2-9-1-12 2-3-3-7-4-12-2Z" fill="#9e0e19" />
      <path d="M24 18v16" stroke="#f2c14e" strokeWidth="2" />
    </svg>
  );
}
