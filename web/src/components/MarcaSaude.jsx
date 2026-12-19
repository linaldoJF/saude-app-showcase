import { Heart } from "lucide-react";

export default function MarcaSaude() {
  return (
    <span className="saude-brand">
      <span className="saude-brand-mark" aria-hidden="true">
        <Heart fill="currentColor" strokeWidth={0} />
      </span>
      <span>Saúde App</span>
    </span>
  );
}
