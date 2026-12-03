import { useState, useEffect } from 'react';
import axios from 'axios';
import { X, Loader2, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function ExerciseFormModal({
  exercise,
  equipment,
  token,
  onClose,
  onApplyModification,
}) {
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!exercise || !token) return;
    setLoading(true);
    setGuide(null);

    axios
      .post(
        `${import.meta.env.VITE_API_URL}/api/ai/exercise-guide`,
        { exercise, equipment },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      .then((res) => setGuide(res.data))
      .catch(() => {
        setGuide({
          targetMuscles: 'Primary Mover & Core Stabilizers',
          formCues: [
            'Brace your core and maintain a neutral spine before initiating movement.',
            'Control the lowering phase for 2 seconds and exhale during exertion.',
          ],
          commonMistake: 'Using momentum instead of controlled muscle tension.',
          jointFriendlyAlternative: `Lighter Tempo ${exercise} (3 sets x 12 reps)`,
        });
      })
      .finally(() => setLoading(false));
  }, [exercise, equipment, token]);

  if (!exercise) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#1F2833] w-full max-w-md rounded-2xl border border-[#66FCF1]/30 p-5 relative space-y-4">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#66FCF1]">
            Form & Safety Coach
          </span>
          <h3 className="text-base sm:text-lg font-bold text-white pr-6 mt-0.5">{exercise}</h3>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2 text-[#66FCF1]">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-xs text-gray-300">Loading form cues...</span>
          </div>
        ) : (
          guide && (
            <div className="space-y-3.5 text-xs sm:text-sm">
              <div className="bg-[#242e3d] p-3 rounded-xl border border-gray-700">
                <div className="text-[11px] text-gray-400">Target Muscles</div>
                <div className="font-bold text-[#00e676] mt-0.5">{guide.targetMuscles}</div>
              </div>

              <div className="bg-[#242e3d] p-3.5 rounded-xl border border-gray-700 space-y-2">
                <div className="font-bold text-white flex items-center gap-1.5 text-xs">
                  <CheckCircle2 className="w-4 h-4 text-[#66FCF1]" />
                  <span>Key Form Cues</span>
                </div>
                <ul className="space-y-1.5 text-gray-200 text-xs">
                  {guide.formCues?.map((cue, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#66FCF1] font-bold">•</span>
                      <span>{cue}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-amber-500/10 p-3 rounded-xl border border-amber-500/30 space-y-1">
                <div className="font-bold text-amber-300 flex items-center gap-1.5 text-xs">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Common Mistake to Avoid</span>
                </div>
                <p className="text-xs text-gray-200">{guide.commonMistake}</p>
              </div>

              <div className="bg-[#00e676]/10 p-3.5 rounded-xl border border-[#00e676]/30 space-y-2.5">
                <div className="font-bold text-[#00e676] flex items-center gap-1.5 text-xs">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Joint-Friendly Alternative</span>
                </div>
                <p className="text-xs text-gray-100 font-medium">
                  {guide.jointFriendlyAlternative}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onApplyModification(guide.jointFriendlyAlternative);
                    onClose();
                  }}
                  className="w-full py-2 rounded-xl bg-[#00e676] text-[#1a1c24] font-bold text-xs active:scale-95 transition cursor-pointer"
                >
                  Replace with Joint-Friendly Version
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}