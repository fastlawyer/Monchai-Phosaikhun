import { Persona, PersonaId } from "../types";
import { personas } from "../personas";
import { UserCheck } from "lucide-react";

interface PersonaSelectorProps {
  selectedPersonaId: PersonaId;
  onSelectPersona: (id: PersonaId) => void;
  disabled?: boolean;
}

export default function PersonaSelector({
  selectedPersonaId,
  onSelectPersona,
  disabled = false,
}: PersonaSelectorProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center space-x-2 text-slate-800">
        <UserCheck className="w-5 h-5 text-indigo-500" />
        <h3 className="text-sm font-semibold font-sans">เลือกเพื่อนคู่คิด (Persona)</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {personas.map((persona) => {
          const isSelected = persona.id === selectedPersonaId;
          return (
            <button
              key={persona.id}
              onClick={() => onSelectPersona(persona.id)}
              disabled={disabled}
              className={`text-left p-4 rounded-2xl border transition-all duration-300 relative flex flex-col justify-between overflow-hidden cursor-pointer ${
                isSelected
                  ? `border-indigo-400 bg-indigo-50/50 shadow-md ring-2 ring-indigo-400/20`
                  : `border-slate-100 hover:border-slate-200 bg-white hover:bg-slate-50/30`
              } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
            >
              {isSelected && (
                <div className="absolute top-0 right-0 bg-gradient-to-l from-indigo-500 to-purple-500 text-white text-[10px] px-2 py-0.5 rounded-bl-xl font-semibold">
                  ใช้งานอยู่
                </div>
              )}
              <div className="space-y-2">
                <div className="flex items-center space-x-3">
                  <span className="text-2xl p-1 bg-white rounded-xl shadow-sm border border-slate-100">
                    {persona.avatar}
                  </span>
                  <div>
                    <h4 className="font-bold text-slate-800 text-sm font-sans">{persona.name}</h4>
                    <span className="text-[10px] text-slate-400 block">{persona.title}</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed font-sans">
                  {persona.description}
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100/70 text-[10px] font-medium text-slate-400 italic">
                {persona.tagline}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
