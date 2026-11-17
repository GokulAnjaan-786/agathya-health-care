'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Pill,
  BookOpen,
  Activity,
  Utensils,
  Clock,
  ShieldAlert,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Plus,
  X,
  Loader2,
  Sparkles,
  Info,
} from 'lucide-react';
import { ApiClient } from '@/lib/api';

const formulationTypes = [
  'Chooranam (Herbal Powder)',
  'Kudineer (Decoction)',
  'Thailam (Medicated Oil)',
  'Mathirai (Pill / Tablet)',
  'Parpam (White Calx)',
  'Chendooram (Red Oxide Calx)',
  'Lehyam (Herbal Jam / Confection)',
  'Ney (Medicated Ghee)',
  'Ennai (Medicated Oil)',
  'Manapagu (Syrup)',
  'Theeneer (Distillate)',
  'Vadagam (Pellet / Lozenge)',
];

const timingOptions = [
  { value: 'BEFORE_FOOD', label: 'Before Food (Verum Vayitril)' },
  { value: 'AFTER_FOOD', label: 'After Food (Unavukku Pin)' },
  { value: 'WITH_FOOD', label: 'With Food' },
  { value: 'EMPTY_STOMACH', label: 'Early Morning Empty Stomach' },
  { value: 'BEDTIME', label: 'Bedtime (Iravu Padukkum Mun)' },
];

interface MedicineFormWizardProps {
  initialData?: any;
  isEdit?: boolean;
}

export interface MedicineFormData {
  code: string;
  englishName: string;
  tamilName: string;
  alternativeNames: string[];
  formulationType: string;
  ingredients: string;
  description: string;
  approvedIndications: string;
  sourceReference: string;
  diseaseIds: string[];
  diseaseNotes: string;
  foodsAllowed: string[];
  foodsToAvoid: string[];
  lifestyleInstructions: string[];
  specialPrecautions: string[];
  additionalInstructions: string;
  dosageForm: string;
  minDose: string;
  maxDose: string;
  unit: string;
  vehicle: string;
  intakeTiming: string;
  prescribedDosage: string;
  morningInstructions: string;
  afternoonInstructions: string;
  nightInstructions: string;
  frequency: string;
  treatmentDuration: string;
  specialInstructions: string;
}

export function MedicineFormWizard({ initialData, isEdit }: MedicineFormWizardProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [diseases, setDiseases] = useState<any[]>([]);
  const [symptoms, setSymptoms] = useState<any[]>([]);

  // Form State
  const [formData, setFormData] = useState<MedicineFormData>({
    code: initialData?.code || '',
    englishName: initialData?.englishName || '',
    tamilName: initialData?.tamilName || '',
    alternativeNames: (initialData?.alternativeNames || []) as string[],
    formulationType: initialData?.formulationType || 'Chooranam (Herbal Powder)',
    ingredients: initialData?.ingredients || '',
    description: initialData?.description || '',
    approvedIndications: initialData?.approvedIndications || '',
    sourceReference: initialData?.sourceReference || 'Siddha Formulary of India / Gunapadam',
    diseaseIds: (initialData?.diseaseMedicines?.map((dm: any) => dm.diseaseId || dm.disease?.id) || []) as string[],
    diseaseNotes: initialData?.diseaseMedicines?.[0]?.indicationNotes || '',
    // Pathiyam
    foodsAllowed: (initialData?.pathiyam?.foodsAllowed || []) as string[],
    foodsToAvoid: (initialData?.pathiyam?.foodsToAvoid || []) as string[],
    lifestyleInstructions: (initialData?.pathiyam?.lifestyleInstructions || []) as string[],
    specialPrecautions: (initialData?.pathiyam?.specialPrecautions || []) as string[],
    additionalInstructions: initialData?.pathiyam?.additionalInstructions || '',
    // Instructions
    dosageForm: initialData?.instructions?.[0]?.dosageForm || '',
    minDose: initialData?.instructions?.[0]?.minDose || '1',
    maxDose: initialData?.instructions?.[0]?.maxDose || '2',
    unit: initialData?.instructions?.[0]?.unit || 'g',
    vehicle: initialData?.instructions?.[0]?.vehicle || 'Warm water',
    intakeTiming: initialData?.instructions?.[0]?.intakeTiming || 'AFTER_FOOD',
    prescribedDosage: initialData?.instructions?.[0]?.prescribedDosage || '1 to 2 grams twice daily',
    morningInstructions: initialData?.instructions?.[0]?.morningInstructions || '1g with warm water after morning meal',
    afternoonInstructions: initialData?.instructions?.[0]?.afternoonInstructions || 'None',
    nightInstructions: initialData?.instructions?.[0]?.nightInstructions || '1g with warm milk before sleep',
    frequency: initialData?.instructions?.[0]?.frequency || 'Twice daily',
    treatmentDuration: initialData?.instructions?.[0]?.treatmentDuration || '15 to 30 days',
    specialInstructions: initialData?.instructions?.[0]?.specialInstructions || '',
  });

  // Tag inputs temp state
  const [altNameInput, setAltNameInput] = useState('');
  const [allowedFoodInput, setAllowedFoodInput] = useState('');
  const [avoidFoodInput, setAvoidFoodInput] = useState('');
  const [lifestyleInput, setLifestyleInput] = useState('');
  const [precautionInput, setPrecautionInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const loadPrerequisites = async () => {
      try {
        const [dRes, sRes] = await Promise.all([
          ApiClient.medical.diseases(),
          ApiClient.medical.symptoms(),
        ]);
        setDiseases(dRes || []);
        setSymptoms(sRes || []);
      } catch (err) {
        console.error('Failed to load diseases/symptoms:', err);
      }
    };
    loadPrerequisites();
  }, []);

  const addTag = (field: 'alternativeNames' | 'foodsAllowed' | 'foodsToAvoid' | 'lifestyleInstructions' | 'specialPrecautions', value: string, setter: (v: string) => void) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (!formData[field].includes(trimmed)) {
      setFormData({
        ...formData,
        [field]: [...formData[field], trimmed],
      });
    }
    setter('');
  };

  const removeTag = (field: 'alternativeNames' | 'foodsAllowed' | 'foodsToAvoid' | 'lifestyleInstructions' | 'specialPrecautions', index: number) => {
    setFormData({
      ...formData,
      [field]: formData[field].filter((_: string, i: number) => i !== index),
    });
  };

  const toggleDisease = (diseaseId: string) => {
    if (formData.diseaseIds.includes(diseaseId)) {
      setFormData({
        ...formData,
        diseaseIds: formData.diseaseIds.filter((id) => id !== diseaseId),
      });
    } else {
      setFormData({
        ...formData,
        diseaseIds: [...formData.diseaseIds, diseaseId],
      });
    }
  };

  const validateStep = (step: number) => {
    const newErrors: Record<string, string> = {};
    if (step === 1) {
      if (!formData.englishName.trim()) newErrors.englishName = 'English name is required';
      if (!formData.tamilName.trim()) newErrors.tamilName = 'Tamil name is required';
      if (!formData.formulationType.trim()) newErrors.formulationType = 'Formulation type is required';
      if (!formData.ingredients.trim()) newErrors.ingredients = 'Ingredients list is required';
      if (!formData.description.trim()) newErrors.description = 'Description is required';
      if (!formData.approvedIndications.trim()) newErrors.approvedIndications = 'Approved indications are required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, 7));
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async (targetStatus: 'DRAFT' | 'PENDING' | 'VERIFIED') => {
    if (!validateStep(1)) {
      setCurrentStep(1);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        code: formData.code || undefined,
        englishName: formData.englishName,
        tamilName: formData.tamilName,
        alternativeNames: formData.alternativeNames,
        formulationType: formData.formulationType,
        ingredients: formData.ingredients,
        description: formData.description,
        approvedIndications: formData.approvedIndications,
        sourceReference: formData.sourceReference,
        verificationStatus: targetStatus,
        diseaseIds: formData.diseaseIds,
        diseaseNotes: formData.diseaseNotes,
        pathiyam: {
          foodsAllowed: formData.foodsAllowed,
          foodsToAvoid: formData.foodsToAvoid,
          lifestyleInstructions: formData.lifestyleInstructions,
          specialPrecautions: formData.specialPrecautions,
          additionalInstructions: formData.additionalInstructions,
        },
        instructions: {
          dosageForm: formData.dosageForm || formData.formulationType,
          minDose: formData.minDose,
          maxDose: formData.maxDose,
          unit: formData.unit,
          vehicle: formData.vehicle,
          intakeTiming: formData.intakeTiming,
          prescribedDosage: formData.prescribedDosage,
          morningInstructions: formData.morningInstructions,
          afternoonInstructions: formData.afternoonInstructions,
          nightInstructions: formData.nightInstructions,
          frequency: formData.frequency,
          treatmentDuration: formData.treatmentDuration,
          specialInstructions: formData.specialInstructions,
        },
      };

      if (isEdit && initialData?.id) {
        await ApiClient.medicines.update(initialData.id, payload);
        if (targetStatus === 'VERIFIED') {
          await ApiClient.medicines.verify(initialData.id, {
            status: 'VERIFIED',
            reviewNotes: 'Verified and approved by doctor during edit review.',
          });
        }
        router.push(`/medical-database/medicines/${initialData.id}`);
      } else {
        const created = await ApiClient.medicines.create(payload);
        if (targetStatus === 'VERIFIED') {
          await ApiClient.medicines.verify(created.id, {
            status: 'VERIFIED',
            reviewNotes: 'Directly verified by authoring practitioner.',
          });
        }
        router.push(`/medical-database/medicines/${created.id}`);
      }
    } catch (err: any) {
      alert(`Save error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const steps = [
    { num: 1, title: 'Basic Information', icon: Pill },
    { num: 2, title: 'Disease Mapping', icon: BookOpen },
    { num: 3, title: 'Symptom Mapping', icon: Activity },
    { num: 4, title: 'Pathiyam Regimen', icon: Utensils },
    { num: 5, title: 'Dosage & Timing', icon: Clock },
    { num: 6, title: 'Precautions & References', icon: ShieldAlert },
    { num: 7, title: 'Review & Save', icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-6">
      {/* Wizard Steps Navigation Bar */}
      <div className="bg-white rounded-2xl p-4 border border-[#E6E9E3] shadow-sm overflow-x-auto">
        <div className="flex items-center justify-between min-w-[750px]">
          {steps.map((s, idx) => {
            const Icon = s.icon;
            const isCompleted = currentStep > s.num;
            const isCurrent = currentStep === s.num;

            return (
              <React.Fragment key={s.num}>
                <button
                  type="button"
                  onClick={() => {
                    if (isCompleted || validateStep(currentStep)) setCurrentStep(s.num);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    isCurrent
                      ? 'bg-[#103D2F] text-amber-300 shadow-md ring-2 ring-emerald-600/30'
                      : isCompleted
                      ? 'bg-emerald-50 text-[#16834A] hover:bg-emerald-100/60'
                      : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${
                      isCurrent
                        ? 'bg-amber-300 text-[#103D2F]'
                        : isCompleted
                        ? 'bg-[#16834A] text-white'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {isCompleted ? '✓' : s.num}
                  </div>
                  <span className="whitespace-nowrap">{s.title}</span>
                </button>
                {idx < steps.length - 1 && (
                  <div className={`h-0.5 flex-1 mx-2 ${isCompleted ? 'bg-[#16834A]' : 'bg-gray-200'}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main Step Form Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#E6E9E3] shadow-sm">
        {/* STEP 1: BASIC INFORMATION */}
        {currentStep === 1 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h3 className="text-lg font-bold text-[#103D2F] flex items-center gap-2">
                <Pill className="w-5 h-5 text-[#16834A]" />
                <span>1. Basic Medicine Information</span>
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Enter classical Siddha medicine nomenclature, botanical ingredients, and pharmacopoeial classification
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Medicine Name in English <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.englishName}
                  onChange={(e) => setFormData({ ...formData, englishName: e.target.value })}
                  placeholder="e.g. Amukkara Chooranam"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-gray-900 focus:outline-none focus:ring-2 ${
                    errors.englishName ? 'border-rose-400 ring-rose-200' : 'border-gray-200 focus:ring-[#16834A]/30 focus:border-[#16834A]'
                  }`}
                />
                {errors.englishName && <p className="text-[11px] text-rose-500 mt-1">{errors.englishName}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Medicine Name in Tamil (தமிழ் பெயர்) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.tamilName}
                  onChange={(e) => setFormData({ ...formData, tamilName: e.target.value })}
                  placeholder="எ.கா. அமுக்கரா சூரணம்"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-gray-900 font-serif focus:outline-none focus:ring-2 ${
                    errors.tamilName ? 'border-rose-400 ring-rose-200' : 'border-gray-200 focus:ring-[#16834A]/30 focus:border-[#16834A]'
                  }`}
                />
                {errors.tamilName && <p className="text-[11px] text-rose-500 mt-1">{errors.tamilName}</p>}
              </div>
            </div>

            {/* Alternative Names */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Alternative Names / Botanical Synonyms
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={altNameInput}
                  onChange={(e) => setAltNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag('alternativeNames', altNameInput, setAltNameInput);
                    }
                  }}
                  placeholder="Type alternative name and press Enter or Add..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
                />
                <button
                  type="button"
                  onClick={() => addTag('alternativeNames', altNameInput, setAltNameInput)}
                  className="px-3.5 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {formData.alternativeNames.map((name: string, idx: number) => (
                  <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-[#16834A] text-xs font-medium border border-emerald-200">
                    {name}
                    <button type="button" onClick={() => removeTag('alternativeNames', idx)} className="hover:text-rose-600">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Formulation Type & Reference */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Medicine Formulation Type (மருந்து வகை) <span className="text-rose-500">*</span>
                </label>
                <select
                  value={formData.formulationType}
                  onChange={(e) => setFormData({ ...formData, formulationType: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
                >
                  {formulationTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Classical Source / Text Reference
                </label>
                <input
                  type="text"
                  value={formData.sourceReference}
                  onChange={(e) => setFormData({ ...formData, sourceReference: e.target.value })}
                  placeholder="e.g. Gunapadam, Siddha Formulary of India (Part I)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
                />
              </div>
            </div>

            {/* Ingredients */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Ingredients & Composition (மருந்துச் சரக்குகள்) <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                value={formData.ingredients}
                onChange={(e) => setFormData({ ...formData, ingredients: e.target.value })}
                placeholder="List ingredients with botanical names, e.g. Withania somnifera (Amukkara), Zingiber officinale (Chukku)..."
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-gray-900 focus:outline-none focus:ring-2 ${
                  errors.ingredients ? 'border-rose-400 ring-rose-200' : 'border-gray-200 focus:ring-[#16834A]/30 focus:border-[#16834A]'
                }`}
              />
              {errors.ingredients && <p className="text-[11px] text-rose-500 mt-1">{errors.ingredients}</p>}
            </div>

            {/* Description & Indications */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Clinical Description & Actions <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe therapeutic actions, gunam pacification (Vatha/Pitha/Kapha), kayakarpam efficacy..."
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-gray-900 focus:outline-none focus:ring-2 ${
                    errors.description ? 'border-rose-400 ring-rose-200' : 'border-gray-200 focus:ring-[#16834A]/30 focus:border-[#16834A]'
                  }`}
                />
                {errors.description && <p className="text-[11px] text-rose-500 mt-1">{errors.description}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Approved Indications & Therapeutic Uses <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={formData.approvedIndications}
                  onChange={(e) => setFormData({ ...formData, approvedIndications: e.target.value })}
                  placeholder="Primary conditions, e.g. Keel Vatham (joint pain), general debility, sleeplessness, respiratory issues..."
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-gray-900 focus:outline-none focus:ring-2 ${
                    errors.approvedIndications ? 'border-rose-400 ring-rose-200' : 'border-gray-200 focus:ring-[#16834A]/30 focus:border-[#16834A]'
                  }`}
                />
                {errors.approvedIndications && <p className="text-[11px] text-rose-500 mt-1">{errors.approvedIndications}</p>}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: DISEASE MAPPING */}
        {currentStep === 2 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h3 className="text-lg font-bold text-[#103D2F] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-amber-700" />
                <span>2. Disease Mapping (நோய் தொடர்பு)</span>
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Select doctor-approved Siddha diseases indicated for this medicine. Powers the Clinical Decision Support System.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {diseases.map((d) => {
                const selected = formData.diseaseIds.includes(d.id);
                return (
                  <div
                    key={d.id}
                    onClick={() => toggleDisease(d.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                      selected
                        ? 'bg-amber-50/80 border-amber-400 shadow-sm ring-1 ring-amber-400'
                        : 'bg-white border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => {}}
                      className="mt-0.5 rounded text-amber-600 focus:ring-amber-500"
                    />
                    <div>
                      <span className="font-mono text-[10px] font-bold text-amber-900 bg-amber-100 px-1.5 py-0.5 rounded">
                        {d.code}
                      </span>
                      <p className="text-xs font-bold text-gray-900 mt-1">{d.englishName}</p>
                      <p className="text-[11px] text-amber-800 font-serif">{d.tamilName}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Clinical Indication Notes
              </label>
              <input
                type="text"
                value={formData.diseaseNotes}
                onChange={(e) => setFormData({ ...formData, diseaseNotes: e.target.value })}
                placeholder="Doctor's clinical notes regarding mapping rationale, stage of disease..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
              />
            </div>
          </div>
        )}

        {/* STEP 3: SYMPTOM MAPPING */}
        {currentStep === 3 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h3 className="text-lg font-bold text-[#103D2F] flex items-center gap-2">
                <Activity className="w-5 h-5 text-rose-700" />
                <span>3. Symptom Mapping & Indications</span>
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Symptoms associated with mapped diseases that this formulation alleviates
              </p>
            </div>

            <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
              <span className="text-xs font-bold text-gray-700 block mb-2">
                Mapped Disease Indications:
              </span>
              {formData.diseaseIds.length === 0 ? (
                <p className="text-xs text-gray-400 italic">No diseases mapped in Step 2. Go back to map diseases.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {diseases
                    .filter((d) => formData.diseaseIds.includes(d.id))
                    .map((d) => (
                      <span key={d.id} className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-semibold">
                        {d.englishName} ({d.tamilName})
                      </span>
                    ))}
                </div>
              )}
            </div>

            <div>
              <span className="text-xs font-bold text-gray-700 block mb-2">
                Verified Classical Symptoms:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {symptoms.map((s) => (
                  <div key={s.id} className="p-2.5 rounded-xl border border-gray-100 bg-white flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-gray-900">{s.englishName}</p>
                      <p className="text-[11px] text-gray-500 font-serif">{s.tamilName}</p>
                    </div>
                    <span className="font-mono text-[10px] text-gray-400">{s.code}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: PATHIYAM REGIMEN */}
        {currentStep === 4 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h3 className="text-lg font-bold text-[#103D2F] flex items-center gap-2">
                <Utensils className="w-5 h-5 text-[#16834A]" />
                <span>4. Dedicated Pathiyam Management (பத்திய முறை)</span>
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Enter classical Siddha dietary allowances, strict food restrictions (Pathiyam), and lifestyle conduct
              </p>
            </div>

            {/* Allowed Foods */}
            <div>
              <label className="block text-xs font-bold text-emerald-800 mb-1">
                Foods Allowed / Wholesome Diet (உட்கொள்ள வேண்டிய உணவுகள்)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={allowedFoodInput}
                  onChange={(e) => setAllowedFoodInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag('foodsAllowed', allowedFoodInput, setAllowedFoodInput);
                    }
                  }}
                  placeholder="e.g. Boiled milk, Pure ghee, Pomegranate, Red hand-pounded rice..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-emerald-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
                />
                <button
                  type="button"
                  onClick={() => addTag('foodsAllowed', allowedFoodInput, setAllowedFoodInput)}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  Add Food
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {formData.foodsAllowed.map((item: string, idx: number) => (
                  <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-medium border border-emerald-300">
                    {item}
                    <button type="button" onClick={() => removeTag('foodsAllowed', idx)} className="hover:text-rose-600">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Foods to Avoid (Pathiyam) */}
            <div>
              <label className="block text-xs font-bold text-amber-800 mb-1">
                Foods to Avoid / Pathiyam Restrictions (தவிர்க்க வேண்டிய உணவுகள்)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={avoidFoodInput}
                  onChange={(e) => setAvoidFoodInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag('foodsToAvoid', avoidFoodInput, setAvoidFoodInput);
                    }
                  }}
                  placeholder="e.g. Tamarind, Brinjal, Potato, Cold refrigerated drinks, Deep fried foods..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-amber-300 text-xs text-gray-900 focus:outline-none focus:border-amber-600"
                />
                <button
                  type="button"
                  onClick={() => addTag('foodsToAvoid', avoidFoodInput, setAvoidFoodInput)}
                  className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  Add Avoid Food
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {formData.foodsToAvoid.map((item: string, idx: number) => (
                  <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-medium border border-amber-300">
                    {item}
                    <button type="button" onClick={() => removeTag('foodsToAvoid', idx)} className="hover:text-rose-600">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Lifestyle Instructions */}
            <div>
              <label className="block text-xs font-bold text-indigo-900 mb-1">
                Lifestyle & Behavioral Conduct (வாழ்வியல் நெறிமுறைகள்)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={lifestyleInput}
                  onChange={(e) => setLifestyleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag('lifestyleInstructions', lifestyleInput, setLifestyleInput);
                    }
                  }}
                  placeholder="e.g. Avoid direct cold wind, 8 hours night sleep, warm sesame oil bath once weekly..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-indigo-200 text-xs text-gray-900 focus:outline-none focus:border-indigo-600"
                />
                <button
                  type="button"
                  onClick={() => addTag('lifestyleInstructions', lifestyleInput, setLifestyleInput)}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {formData.lifestyleInstructions.map((item: string, idx: number) => (
                  <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-900 text-xs font-medium border border-indigo-200">
                    {item}
                    <button type="button" onClick={() => removeTag('lifestyleInstructions', idx)} className="hover:text-rose-600">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Additional Pathiyam Notes */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Additional Pathiyam Notes
              </label>
              <textarea
                rows={2}
                value={formData.additionalInstructions}
                onChange={(e) => setFormData({ ...formData, additionalInstructions: e.target.value })}
                placeholder="Specific instructions for elderly, seasonal variations, or dietary alternatives..."
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
              />
            </div>
          </div>
        )}

        {/* STEP 5: DOSAGE & TIMING */}
        {currentStep === 5 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h3 className="text-lg font-bold text-[#103D2F] flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-700" />
                <span>5. Dosage & Administration Guidelines (அளவு மற்றும் கால அட்டவணை)</span>
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Classical dosage instructions manually entered or approved by the physician
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Prescribed Dosage Formula
                </label>
                <input
                  type="text"
                  value={formData.prescribedDosage}
                  onChange={(e) => setFormData({ ...formData, prescribedDosage: e.target.value })}
                  placeholder="e.g. 1 to 2 grams twice daily"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Intake Timing (உட்கொள்ளும் நேரம்)
                </label>
                <select
                  value={formData.intakeTiming}
                  onChange={(e) => setFormData({ ...formData, intakeTiming: e.target.value as any })}
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
                >
                  {timingOptions.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Vehicle / Anupanam (துணை மருந்து)
                </label>
                <input
                  type="text"
                  value={formData.vehicle}
                  onChange={(e) => setFormData({ ...formData, vehicle: e.target.value })}
                  placeholder="e.g. Warm cow milk, Honey, Warm water"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
                />
              </div>
            </div>

            {/* Morning / Afternoon / Night Specifics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 p-4 rounded-xl bg-gray-50 border border-gray-200">
              <div>
                <label className="block text-xs font-bold text-amber-800 mb-1">
                  Morning Dose (காலை)
                </label>
                <textarea
                  rows={2}
                  value={formData.morningInstructions}
                  onChange={(e) => setFormData({ ...formData, morningInstructions: e.target.value })}
                  placeholder="e.g. 1g with honey after breakfast"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-800 mb-1">
                  Afternoon Dose (மதியம்)
                </label>
                <textarea
                  rows={2}
                  value={formData.afternoonInstructions}
                  onChange={(e) => setFormData({ ...formData, afternoonInstructions: e.target.value })}
                  placeholder="e.g. None or 1 tablet with warm water"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-purple-800 mb-1">
                  Night Dose (இரவு)
                </label>
                <textarea
                  rows={2}
                  value={formData.nightInstructions}
                  onChange={(e) => setFormData({ ...formData, nightInstructions: e.target.value })}
                  placeholder="e.g. 1 to 2g with warm milk before sleep"
                  className="w-full px-3 py-2 rounded-lg border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
                />
              </div>
            </div>

            {/* Frequency & Duration */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Frequency
                </label>
                <input
                  type="text"
                  value={formData.frequency}
                  onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                  placeholder="e.g. Twice daily, Once at bedtime"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Treatment Duration (சிகிச்சை காலம்)
                </label>
                <input
                  type="text"
                  value={formData.treatmentDuration}
                  onChange={(e) => setFormData({ ...formData, treatmentDuration: e.target.value })}
                  placeholder="e.g. 15 to 30 days, 45 days"
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: PRECAUTIONS & REFERENCES */}
        {currentStep === 6 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h3 className="text-lg font-bold text-[#103D2F] flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-700" />
                <span>6. Special Precautions & Classical Citations</span>
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Contraindications, toxicological safety, and classical literature reference
              </p>
            </div>

            {/* Special Precautions Tag List */}
            <div>
              <label className="block text-xs font-bold text-rose-800 mb-1">
                Special Precautions & Contraindications
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={precautionInput}
                  onChange={(e) => setPrecautionInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag('specialPrecautions', precautionInput, setPrecautionInput);
                    }
                  }}
                  placeholder="e.g. Not recommended in acute pregnancy, strictly avoid overdose..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-rose-200 text-xs text-gray-900 focus:outline-none focus:border-rose-600"
                />
                <button
                  type="button"
                  onClick={() => addTag('specialPrecautions', precautionInput, setPrecautionInput)}
                  className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold transition-colors"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {formData.specialPrecautions.map((item: string, idx: number) => (
                  <span key={idx} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-900 text-xs font-medium border border-rose-200">
                    {item}
                    <button type="button" onClick={() => removeTag('specialPrecautions', idx)} className="hover:text-rose-600">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Specific Handling or Preparation Instructions
              </label>
              <textarea
                rows={3}
                value={formData.specialInstructions}
                onChange={(e) => setFormData({ ...formData, specialInstructions: e.target.value })}
                placeholder="e.g. Store in airtight glass container. Keep protected from moisture and direct sunlight."
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-900 focus:outline-none focus:border-[#16834A]"
              />
            </div>
          </div>
        )}

        {/* STEP 7: REVIEW & SAVE */}
        {currentStep === 7 && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h3 className="text-lg font-bold text-[#103D2F] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#16834A]" />
                <span>7. Review Medicine Monograph & Submit</span>
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Inspect the complete monograph preview before committing to database
              </p>
            </div>

            {/* Monograph Preview Card */}
            <div className="p-6 rounded-2xl bg-[#FBFBFA] border border-[#E6E9E3] space-y-5">
              <div className="border-b border-gray-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold text-[#16834A] bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    {formData.code || 'Auto-generated ID'}
                  </span>
                  <h4 className="text-xl font-bold text-[#103D2F] mt-1">{formData.englishName}</h4>
                  <p className="text-sm font-serif text-[#16834A] font-bold">{formData.tamilName}</p>
                </div>
                <div className="text-right">
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                    {formData.formulationType}
                  </span>
                  <p className="text-[11px] text-gray-400 mt-1 font-mono">{formData.sourceReference}</p>
                </div>
              </div>

              {/* Indications & Ingredients */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="font-bold text-gray-700 block mb-1">Approved Indications:</span>
                  <p className="text-gray-600 bg-white p-3 rounded-xl border border-gray-100 leading-relaxed">
                    {formData.approvedIndications || 'No indications entered'}
                  </p>
                </div>
                <div>
                  <span className="font-bold text-gray-700 block mb-1">Ingredients:</span>
                  <p className="text-gray-600 bg-white p-3 rounded-xl border border-gray-100 leading-relaxed">
                    {formData.ingredients || 'No ingredients entered'}
                  </p>
                </div>
              </div>

              {/* Pathiyam Box Preview */}
              <div className="p-4 rounded-xl bg-white border border-emerald-200/60 space-y-3">
                <span className="text-xs font-bold text-[#103D2F] flex items-center gap-1.5">
                  <Utensils className="w-4 h-4 text-[#16834A]" />
                  <span>Dedicated Pathiyam Regimen</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="font-semibold text-emerald-800 block mb-1">Wholesome Foods (Allowed):</span>
                    <div className="flex flex-wrap gap-1">
                      {formData.foodsAllowed.length === 0 ? (
                        <span className="text-gray-400 italic text-[11px]">None specified</span>
                      ) : (
                        formData.foodsAllowed.map((f: string, i: number) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 border border-emerald-200 text-[11px]">
                            {f}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                  <div>
                    <span className="font-semibold text-amber-800 block mb-1">Pathiyam Restrictions (Avoid):</span>
                    <div className="flex flex-wrap gap-1">
                      {formData.foodsToAvoid.length === 0 ? (
                        <span className="text-gray-400 italic text-[11px]">None specified</span>
                      ) : (
                        formData.foodsToAvoid.map((f: string, i: number) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[11px]">
                            {f}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Dosage preview */}
              <div className="p-4 rounded-xl bg-white border border-gray-200 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <span className="font-bold text-gray-700 block">Prescribed Dosage:</span>
                  <span className="text-gray-600">{formData.prescribedDosage}</span>
                </div>
                <div>
                  <span className="font-bold text-gray-700 block">Intake Timing:</span>
                  <span className="text-gray-600">{formData.intakeTiming}</span>
                </div>
                <div>
                  <span className="font-bold text-gray-700 block">Vehicle (Anupanam):</span>
                  <span className="text-gray-600">{formData.vehicle}</span>
                </div>
                <div>
                  <span className="font-bold text-gray-700 block">Duration:</span>
                  <span className="text-gray-600">{formData.treatmentDuration}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Wizard Controls Footer */}
        <div className="flex items-center justify-between pt-6 border-t border-gray-100 mt-6">
          <button
            type="button"
            disabled={currentStep === 1 || submitting}
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          <div className="flex items-center gap-3">
            {currentStep < 7 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#16834A] text-white text-xs font-semibold hover:bg-[#103D2F] transition-all shadow-md shadow-emerald-950/10"
              >
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmit('DRAFT')}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
                >
                  Save as Draft
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmit('PENDING')}
                  className="px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-colors disabled:opacity-50"
                >
                  Submit for Verification
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSubmit('VERIFIED')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#16834A] text-white text-xs font-semibold hover:bg-[#103D2F] transition-all shadow-md shadow-emerald-950/10 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Approve & Verify</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default MedicineFormWizard;
