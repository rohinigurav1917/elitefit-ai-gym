import { useState } from 'react';
import axios from 'axios';
import { Camera, Upload, Loader2, Sparkles, PlusCircle, Check } from 'lucide-react';

export default function MealScanner({ token, onOpenAuth }) {
  const [preview, setPreview] = useState(null);
  const [imageData, setImageData] = useState(null);
  const [notes, setNotes] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [logged, setLogged] = useState(false);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result;
      setPreview(dataUrl);
      const base64 = dataUrl.split(',')[1];
      setImageData({ base64, mimeType: file.type });
      setResult(null);
      setLogged(false);
    };
    reader.readAsDataURL(file);
  };

  const analyzePhoto = async () => {
    if (!imageData) return;
    setLoading(true);
    setLogged(false);
    try {
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL}/api/ai/analyze-meal`, {
        imageBase64: imageData.base64,
        mimeType: imageData.mimeType,
        notes,
      });
      setResult(data);
    } catch (err) {
      alert(err.response?.data?.error || 'Could not analyze meal image.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogToTracker = async () => {
    if (!token) {
      onOpenAuth();
      return;
    }
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/tracker/log`,
        { addProteinGrams: result.proteinGrams },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setLogged(true);
    } catch {
      alert('Failed to log meal protein');
    }
  };

  return (
    <div className="animate-panel space-y-5 pb-24 sm:pb-10">
      <div className="glow-card p-4 sm:p-5 rounded-2xl space-y-4">
        <div className="flex items-center gap-2">
          <Camera className="w-5 h-5 text-[#66FCF1]" />
          <h2 className="text-base sm:text-xl font-bold text-white">AI Meal Calorie Scanner</h2>
        </div>
        <p className="text-xs text-gray-400">
          Snap or upload your plate (roti, dal, paneer, chicken, smoothie) to estimate calories & macros.
        </p>

        <label className="flex flex-col items-center justify-center border-2 border-dashed border-gray-700 hover:border-[#66FCF1] rounded-2xl p-6 cursor-pointer bg-[#1a1c24] transition text-center">
          {preview ? (
            <img src={preview} alt="Meal preview" className="max-h-56 rounded-xl object-contain" />
          ) : (
            <>
              <Upload className="w-8 h-8 text-[#66FCF1] mb-2" />
              <span className="text-xs sm:text-sm font-semibold text-white">
                Tap to Upload or Take Photo
              </span>
              <span className="text-[11px] text-gray-500 mt-1">JPG, PNG, or WEBP</span>
            </>
          )}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFile}
            className="hidden"
          />
        </label>

        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional note (e.g., 1 tsp ghee, 2 rotis)"
          className="w-full bg-[#1a1c24] text-white p-3 rounded-xl border border-gray-700 focus:border-[#66FCF1] outline-none text-xs sm:text-sm"
        />

        <button
          type="button"
          onClick={analyzePhoto}
          disabled={!imageData || loading}
          className="w-full py-3 px-4 rounded-xl bg-[#66FCF1] text-[#1a1c24] font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Analyzing Plate...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>Estimate Calories & Macros</span>
            </>
          )}
        </button>
      </div>

      {result && (
        <div className="glow-card p-5 rounded-2xl border-[#00e676]/30 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base sm:text-lg font-bold text-white">{result.mealName}</h3>
            <span className="px-3 py-1 rounded-full bg-[#00e676]/15 text-[#00e676] font-bold text-xs sm:text-sm shrink-0">
              {result.calories} kcal
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-[#1a1c24] p-3 rounded-xl">
              <div className="text-[11px] text-gray-400">Protein</div>
              <div className="font-bold text-[#66FCF1]">{result.proteinGrams}g</div>
            </div>
            <div className="bg-[#1a1c24] p-3 rounded-xl">
              <div className="text-[11px] text-gray-400">Carbs</div>
              <div className="font-bold text-white">{result.carbsGrams}g</div>
            </div>
            <div className="bg-[#1a1c24] p-3 rounded-xl">
              <div className="text-[11px] text-gray-400">Fats</div>
              <div className="font-bold text-white">{result.fatsGrams}g</div>
            </div>
          </div>

          <div className="text-xs text-gray-300">
            <strong className="text-white">Detected: </strong>
            {result.itemsDetected?.join(', ')}
          </div>

          <div className="bg-[#1a1c24] p-3 rounded-xl text-xs text-[#66FCF1]">
            <strong>Coach Tip: </strong>
            {result.healthTip}
          </div>

          <button
            type="button"
            onClick={handleLogToTracker}
            disabled={logged}
            className="w-full py-3 rounded-xl bg-[#00e676] text-[#1a1c24] font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-75"
          >
            {logged ? (
              <>
                <Check className="w-4 h-4 shrink-0" />
                <span>Added +{result.proteinGrams}g Protein to Today's Log</span>
              </>
            ) : (
              <>
                <PlusCircle className="w-4 h-4 shrink-0" />
                <span>Log +{result.proteinGrams}g Protein to Today's Tracker</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}