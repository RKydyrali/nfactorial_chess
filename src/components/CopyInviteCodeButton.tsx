import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function CopyInviteCodeButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button
      onClick={handleCopy}
      className="flex h-8 w-8 items-center justify-center text-[#64748B] transition-colors hover:text-[#3B82F6]"
      title="Copy room code"
    >
      {copied ? <Check size={18} className="text-[#10B981]" /> : <Copy size={18} />}
    </button>
  );
}
