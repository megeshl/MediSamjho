import type {
  DuplicateIngredientAlert,
  InteractionResultItem,
  Medication,
} from '../src/types.ts';

interface MonographEntry {
  canonical: string;
  aliases: string[];
  drugClass: string;
}

interface PairInteractionRule {
  ingredientA: string;
  ingredientB: string;
  category: 'RED' | 'AMBER';
  severityClassification: string;
  description: string;
  source: string;
  recommendedNextStep: string;
}

const VALIDATED_INGREDIENTS: MonographEntry[] = [
  {
    canonical: 'Paracetamol (Acetaminophen)',
    aliases: ['paracetamol', 'acetaminophen', 'dolo', 'crocin', 'calpol', 'tylenol', 'p-500', 'p-650'],
    drugClass: 'Analgesic / Antipyretic',
  },
  {
    canonical: 'Ibuprofen',
    aliases: ['ibuprofen', 'brufen', 'advil', 'combiflam'],
    drugClass: 'NSAID',
  },
  {
    canonical: 'Diclofenac',
    aliases: ['diclofenac', 'voveran', 'voltaren'],
    drugClass: 'NSAID',
  },
  {
    canonical: 'Aspirin (Acetylsalicylic Acid)',
    aliases: ['aspirin', 'ecosprin', 'acetylsalicylic acid', 'disprin'],
    drugClass: 'Antiplatelet / NSAID',
  },
  {
    canonical: 'Clopidogrel',
    aliases: ['clopidogrel', 'plavix', 'clopilet', 'deplatt'],
    drugClass: 'Antiplatelet',
  },
  {
    canonical: 'Warfarin',
    aliases: ['warfarin', 'coumadin', 'warf'],
    drugClass: 'Anticoagulant',
  },
  {
    canonical: 'Omeprazole',
    aliases: ['omeprazole', 'omez', 'prilosec'],
    drugClass: 'Proton Pump Inhibitor',
  },
  {
    canonical: 'Pantoprazole',
    aliases: ['pantoprazole', 'pan', 'pantocid', 'pan-d', 'protonix'],
    drugClass: 'Proton Pump Inhibitor',
  },
  {
    canonical: 'Metformin',
    aliases: ['metformin', 'glycomet', 'glucophage', 'obimet'],
    drugClass: 'Biguanide Antidiabetic',
  },
  {
    canonical: 'Glimepiride',
    aliases: ['glimepiride', 'amaryl', 'glimy'],
    drugClass: 'Sulfonylurea Antidiabetic',
  },
  {
    canonical: 'Amlodipine',
    aliases: ['amlodipine', 'amlokind', 'stamlo', 'norvasc'],
    drugClass: 'Calcium Channel Blocker',
  },
  {
    canonical: 'Telmisartan',
    aliases: ['telmisartan', 'telma', 'micardis', 'telsar'],
    drugClass: 'ARB Antihypertensive',
  },
  {
    canonical: 'Enalapril',
    aliases: ['enalapril', 'envas', 'vasotec'],
    drugClass: 'ACE Inhibitor',
  },
  {
    canonical: 'Losartan',
    aliases: ['losartan', 'losar', 'cozaar', 'repace'],
    drugClass: 'ARB Antihypertensive',
  },
  {
    canonical: 'Spironolactone',
    aliases: ['spironolactone', 'aldactone'],
    drugClass: 'Potassium-Sparing Diuretic',
  },
  {
    canonical: 'Furosemide',
    aliases: ['furosemide', 'lasix', 'frusenex'],
    drugClass: 'Loop Diuretic',
  },
  {
    canonical: 'Atorvastatin',
    aliases: ['atorvastatin', 'atorva', 'lipitor', 'tonact'],
    drugClass: 'Statin',
  },
  {
    canonical: 'Rosuvastatin',
    aliases: ['rosuvastatin', 'rosuvas', 'crestor', 'rozavel'],
    drugClass: 'Statin',
  },
  {
    canonical: 'Simvastatin',
    aliases: ['simvastatin', 'zocor', 'simvotin'],
    drugClass: 'Statin',
  },
  {
    canonical: 'Levothyroxine',
    aliases: ['levothyroxine', 'thyronorm', 'eltroxin', 'synthroid'],
    drugClass: 'Thyroid Hormone',
  },
  {
    canonical: 'Calcium Carbonate',
    aliases: ['calcium', 'shelcal', 'calcium carbonate', 'calcimax'],
    drugClass: 'Mineral Supplement',
  },
  {
    canonical: 'Ferrous Sulfate (Iron)',
    aliases: ['iron', 'ferrous', 'ferrous sulfate', 'fefol', 'autrin'],
    drugClass: 'Iron Supplement',
  },
  {
    canonical: 'Ciprofloxacin',
    aliases: ['ciprofloxacin', 'ciplox', 'cipro'],
    drugClass: 'Fluoroquinolone Antibiotic',
  },
  {
    canonical: 'Azithromycin',
    aliases: ['azithromycin', 'azithral', 'azee', 'zithromax'],
    drugClass: 'Macrolide Antibiotic',
  },
  {
    canonical: 'Amoxicillin',
    aliases: ['amoxicillin', 'mox', 'augmentin', 'amoxil'],
    drugClass: 'Penicillin Antibiotic',
  },
  {
    canonical: 'Digoxin',
    aliases: ['digoxin', 'lanoxin'],
    drugClass: 'Cardiac Glycoside',
  },
  {
    canonical: 'Sertraline',
    aliases: ['sertraline', 'zoloft', 'serta'],
    drugClass: 'SSRI Antidepressant',
  },
  {
    canonical: 'Tramadol',
    aliases: ['tramadol', 'ultracet', 'trazodol'],
    drugClass: 'Opioid Analgesic',
  },
  {
    canonical: 'Cetirizine',
    aliases: ['cetirizine', 'cetzine', 'zyrtec', 'okacet'],
    drugClass: 'Antihistamine',
  },
  {
    canonical: 'Montelukast',
    aliases: ['montelukast', 'montair', 'singulair'],
    drugClass: 'Leukotriene Receptor Antagonist',
  },
];

const VALIDATED_INTERACTIONS: PairInteractionRule[] = [
  {
    ingredientA: 'Clopidogrel',
    ingredientB: 'Omeprazole',
    category: 'RED',
    severityClassification: 'Major Interaction (FDA Drug Safety Communication)',
    description:
      'Omeprazole can reduce the body’s ability to activate clopidogrel, which may make clopidogrel less effective at preventing blood clots.',
    source: 'FDA Drug Safety Monograph & DailyMed Clinical Pharmacology Database',
    recommendedNextStep:
      'Consult your prescribing doctor or cardiologist promptly to review whether an alternative stomach-protecting medicine is appropriate. Do not stop clopidogrel on your own.',
  },
  {
    ingredientA: 'Warfarin',
    ingredientB: 'Aspirin (Acetylsalicylic Acid)',
    category: 'RED',
    severityClassification: 'Major Interaction (Bleeding Risk)',
    description:
      'Taking warfarin together with aspirin significantly increases the risk of serious bleeding, including stomach or internal bleeding.',
    source: 'MedlinePlus / FDA DailyMed Anticoagulant Reference',
    recommendedNextStep:
      'Speak with your doctor or anticoagulation clinic promptly to confirm whether both medicines are intentionally prescribed together and monitored.',
  },
  {
    ingredientA: 'Warfarin',
    ingredientB: 'Ibuprofen',
    category: 'RED',
    severityClassification: 'Major Interaction (Bleeding Risk)',
    description:
      'Combining warfarin with ibuprofen raises the risk of gastrointestinal bleeding and may heighten blood-thinning effects.',
    source: 'WHO Essential Medicines & FDA DailyMed Monograph',
    recommendedNextStep:
      'Contact your doctor or pharmacist promptly before taking ibuprofen alongside warfarin.',
  },
  {
    ingredientA: 'Warfarin',
    ingredientB: 'Diclofenac',
    category: 'RED',
    severityClassification: 'Major Interaction (Bleeding Risk)',
    description:
      'Combining warfarin with diclofenac increases the risk of severe stomach irritation and bleeding.',
    source: 'FDA DailyMed / BNF Clinical Interaction Reference',
    recommendedNextStep:
      'Ask your doctor or pharmacist promptly about safer pain-relief options.',
  },
  {
    ingredientA: 'Telmisartan',
    ingredientB: 'Spironolactone',
    category: 'RED',
    severityClassification: 'Major Interaction (Hyperkalemia Risk)',
    description:
      'Both telmisartan and spironolactone can raise potassium levels in the blood. Taken together, they require careful blood potassium and kidney monitoring.',
    source: 'FDA DailyMed Renin-Angiotensin Monograph',
    recommendedNextStep:
      'Review this combination with your doctor to confirm regular potassium blood monitoring is scheduled.',
  },
  {
    ingredientA: 'Enalapril',
    ingredientB: 'Spironolactone',
    category: 'RED',
    severityClassification: 'Major Interaction (Hyperkalemia Risk)',
    description:
      'Using enalapril with spironolactone can lead to elevated potassium levels in the blood, especially in older adults or those with kidney conditions.',
    source: 'FDA DailyMed / BNF Clinical Reference',
    recommendedNextStep:
      'Discuss this combination with your doctor or pharmacist promptly to verify monitoring.',
  },
  {
    ingredientA: 'Losartan',
    ingredientB: 'Spironolactone',
    category: 'RED',
    severityClassification: 'Major Interaction (Hyperkalemia Risk)',
    description:
      'Combining losartan and spironolactone increases the chance of high blood potassium levels.',
    source: 'FDA DailyMed Clinical Reference',
    recommendedNextStep:
      'Consult your doctor promptly to confirm whether kidney and potassium checks are needed.',
  },
  {
    ingredientA: 'Sertraline',
    ingredientB: 'Tramadol',
    category: 'RED',
    severityClassification: 'Major Interaction (Serotonin Syndrome Risk)',
    description:
      'Using sertraline and tramadol together can increase serotonin levels excessively and may also increase seizure risk.',
    source: 'FDA DailyMed Central Nervous System Monograph',
    recommendedNextStep:
      'Contact your prescribing doctor or pharmacist promptly to review this combination before taking both.',
  },
  {
    ingredientA: 'Digoxin',
    ingredientB: 'Furosemide',
    category: 'AMBER',
    severityClassification: 'Moderate Interaction (Electrolyte Sensitivity)',
    description:
      'Furosemide can lower blood potassium and magnesium levels, which may increase sensitivity to digoxin.',
    source: 'BNF / FDA DailyMed Cardiac Glycoside Reference',
    recommendedNextStep:
      'Ask your doctor or pharmacist whether routine electrolyte checks are recommended while taking both.',
  },
  {
    ingredientA: 'Aspirin (Acetylsalicylic Acid)',
    ingredientB: 'Ibuprofen',
    category: 'AMBER',
    severityClassification: 'Moderate Interaction (Reduced Antiplatelet Effect & GI Risk)',
    description:
      'Ibuprofen may interfere with low-dose aspirin’s heart-protective effect and increase stomach irritation risk.',
    source: 'FDA Drug Interaction Monograph',
    recommendedNextStep:
      'Check with your pharmacist or doctor regarding timing or safer pain relief alternatives.',
  },
  {
    ingredientA: 'Amlodipine',
    ingredientB: 'Simvastatin',
    category: 'AMBER',
    severityClassification: 'Moderate Interaction (Dose Limit Advisory)',
    description:
      'Amlodipine can increase simvastatin levels in the blood, raising the chance of muscle aches when simvastatin doses exceed 20 mg.',
    source: 'FDA Drug Safety Communication (Simvastatin Dose Limitation)',
    recommendedNextStep:
      'Confirm your simvastatin strength with your doctor or pharmacist.',
  },
  {
    ingredientA: 'Levothyroxine',
    ingredientB: 'Calcium Carbonate',
    category: 'AMBER',
    severityClassification: 'Moderate Interaction (Reduced Absorption)',
    description:
      'Calcium supplements can prevent your body from properly absorbing levothyroxine if taken at the same time.',
    source: 'FDA DailyMed / Endocrine Clinical Reference',
    recommendedNextStep:
      'Ask your pharmacist about spacing calcium and thyroid medicine by several hours.',
  },
  {
    ingredientA: 'Levothyroxine',
    ingredientB: 'Ferrous Sulfate (Iron)',
    category: 'AMBER',
    severityClassification: 'Moderate Interaction (Reduced Absorption)',
    description:
      'Iron supplements bind to levothyroxine in the stomach and reduce how much thyroid medicine your body absorbs.',
    source: 'FDA DailyMed / MedlinePlus Monograph',
    recommendedNextStep:
      'Ask your doctor or pharmacist about separating the timing of levothyroxine and iron tablets.',
  },
  {
    ingredientA: 'Ciprofloxacin',
    ingredientB: 'Calcium Carbonate',
    category: 'AMBER',
    severityClassification: 'Moderate Interaction (Reduced Antibiotic Absorption)',
    description:
      'Calcium can significantly lower the amount of ciprofloxacin absorbed, making the antibiotic less effective.',
    source: 'FDA DailyMed Fluoroquinolone Monograph',
    recommendedNextStep:
      'Consult your pharmacist on how to space doses properly.',
  },
  {
    ingredientA: 'Ciprofloxacin',
    ingredientB: 'Ferrous Sulfate (Iron)',
    category: 'AMBER',
    severityClassification: 'Moderate Interaction (Reduced Antibiotic Absorption)',
    description:
      'Iron supplements can reduce ciprofloxacin absorption in the digestive tract.',
    source: 'FDA DailyMed Fluoroquinolone Monograph',
    recommendedNextStep:
      'Consult your pharmacist on proper dose spacing.',
  },
  {
    ingredientA: 'Metformin',
    ingredientB: 'Glimepiride',
    category: 'AMBER',
    severityClassification: 'Moderate Interaction (Additive Blood Sugar Lowering)',
    description:
      'While often prescribed together intentionally for diabetes control, combining metformin and glimepiride increases the chance of low blood sugar (hypoglycemia).',
    source: 'ADA / FDA DailyMed Diabetes Management Reference',
    recommendedNextStep:
      'Confirm with your doctor that both were prescribed together and ask how to recognize low blood sugar symptoms.',
  },
  {
    ingredientA: 'Aspirin (Acetylsalicylic Acid)',
    ingredientB: 'Clopidogrel',
    category: 'AMBER',
    severityClassification: 'Moderate-to-Major Dual Antiplatelet Review',
    description:
      'Combining aspirin and clopidogrel increases bleeding risk. Doctors sometimes prescribe both intentionally after heart procedures, so active confirmation is important.',
    source: 'ACC/AHA & FDA Dual Antiplatelet Monograph',
    recommendedNextStep:
      'Confirm with your doctor that taking both is part of your current plan, and report any unusual bruising or bleeding.',
  },
  {
    ingredientA: 'Atorvastatin',
    ingredientB: 'Azithromycin',
    category: 'AMBER',
    severityClassification: 'Moderate Interaction (Statin Exposure Monitoring)',
    description:
      'Combining macrolide antibiotics with statins may occasionally increase muscle-related side effects.',
    source: 'FDA DailyMed Statin Reference',
    recommendedNextStep:
      'Let your doctor or pharmacist know if you experience unusual muscle pain or weakness.',
  },
];

export function resolveCanonicalIngredient(medicineName: string, activeIngredient?: string): string | null {
  const haystack = `${medicineName} ${activeIngredient || ''}`.toLowerCase();
  for (const entry of VALIDATED_INGREDIENTS) {
    if (entry.canonical.toLowerCase() === haystack.trim()) {
      return entry.canonical;
    }
    for (const alias of entry.aliases) {
      if (haystack.includes(alias)) {
        return entry.canonical;
      }
    }
  }
  return null;
}

export function runValidatedSafetyCheck(medications: Medication[]): {
  duplicates: DuplicateIngredientAlert[];
  results: InteractionResultItem[];
  dataSource: string;
} {
  const activeMeds = medications.filter((m) => m.confirmationStatus === 'confirmed');
  const resolved = activeMeds.map((med) => ({
    med,
    canonical: resolveCanonicalIngredient(med.medicineName, med.activeIngredient),
  }));

  // 1. Identify duplicate active ingredients (distinct from drug-drug interactions)
  const ingredientGroups = new Map<string, Medication[]>();
  for (const item of resolved) {
    const key =
      item.canonical ||
      (item.med.activeIngredient && item.med.activeIngredient.trim().length > 1
        ? item.med.activeIngredient.trim()
        : null);
    if (!key) continue;
    const normalizedKey = key.toLowerCase();
    const list = ingredientGroups.get(normalizedKey) || [];
    list.push(item.med);
    ingredientGroups.set(normalizedKey, list);
  }

  const duplicates: DuplicateIngredientAlert[] = [];
  for (const [, group] of ingredientGroups.entries()) {
    if (group.length > 1) {
      const displayIngredient =
        resolveCanonicalIngredient(group[0].medicineName, group[0].activeIngredient) ||
        group[0].activeIngredient;
      duplicates.push({
        ingredient: displayIngredient,
        medicines: group.map((m) => `${m.medicineName}${m.strength ? ` (${m.strength})` : ''}`),
        description: `Multiple confirmed medicines in your list contain the same active ingredient (${displayIngredient}). Taking duplicate ingredients from separate prescriptions can unintentionally increase your total dose.`,
        recommendedNextStep:
          'Speak with your doctor or pharmacist to confirm whether both prescriptions are intended or if one contains a duplicate ingredient.',
      });
    }
  }

  // 2. Pairwise drug-drug interaction check
  const results: InteractionResultItem[] = [];
  for (let i = 0; i < resolved.length; i++) {
    for (let j = i + 1; j < resolved.length; j++) {
      const a = resolved[i];
      const b = resolved[j];
      const nameA = `${a.med.medicineName}${a.med.strength ? ` ${a.med.strength}` : ''}`;
      const nameB = `${b.med.medicineName}${b.med.strength ? ` ${b.med.strength}` : ''}`;
      const pairId = `${a.med.medicationId}_${b.med.medicationId}`;

      if (!a.canonical || !b.canonical) {
        results.push({
          pairId,
          medicineA: nameA,
          medicineB: nameB,
          ingredientA: a.canonical || a.med.activeIngredient || 'Unidentified ingredient',
          ingredientB: b.canonical || b.med.activeIngredient || 'Unidentified ingredient',
          category: 'UNVERIFIED',
          type: 'unverified',
          severityClassification: 'Not Verified in Database',
          description:
            'Interaction status could not be verified because one or both medicines could not be matched to a validated active-ingredient monograph in the available database.',
          source: 'MediSamjho Validated Clinical Monograph Index',
          recommendedNextStep:
            'Please ask your pharmacist or prescribing doctor to verify this combination directly.',
        });
        continue;
      }

      if (a.canonical === b.canonical) {
        // Duplicate active ingredient handled separately, also flag clearly in pair list
        results.push({
          pairId,
          medicineA: nameA,
          medicineB: nameB,
          ingredientA: a.canonical,
          ingredientB: b.canonical,
          category: 'AMBER',
          type: 'duplicate_ingredient',
          severityClassification: 'Duplicate Active Ingredient',
          description: `Both medicines contain the same active ingredient (${a.canonical}). This is a duplicate ingredient overlap rather than a cross-drug interaction.`,
          source: 'Validated Active Ingredient Monograph Match',
          recommendedNextStep:
            'Verify with your doctor or pharmacist before taking both medicines together.',
        });
        continue;
      }

      const match = VALIDATED_INTERACTIONS.find(
        (rule) =>
          (rule.ingredientA === a.canonical && rule.ingredientB === b.canonical) ||
          (rule.ingredientA === b.canonical && rule.ingredientB === a.canonical)
      );

      if (match) {
        results.push({
          pairId,
          medicineA: nameA,
          medicineB: nameB,
          ingredientA: a.canonical,
          ingredientB: b.canonical,
          category: match.category,
          type: 'drug_interaction',
          severityClassification: match.severityClassification,
          description: match.description,
          source: match.source,
          recommendedNextStep: match.recommendedNextStep,
        });
      } else {
        results.push({
          pairId,
          medicineA: nameA,
          medicineB: nameB,
          ingredientA: a.canonical,
          ingredientB: b.canonical,
          category: 'GREEN',
          type: 'no_interaction_found',
          severityClassification: 'No Interaction Listed in Available Database',
          description:
            'No interaction identified in the available database for the checked pair. This does not guarantee safety, as individual health conditions, kidney/liver function, and doses matter.',
          source: 'MediSamjho Validated Clinical Monograph Index (FDA DailyMed / MedlinePlus / BNF)',
          recommendedNextStep:
            'Always keep an updated list of all prescriptions, supplements, and over-the-counter medicines to review with your doctor or pharmacist.',
        });
      }
    }
  }

  return {
    duplicates,
    results,
    dataSource:
      'MediSamjho Validated Clinical Monograph Index (curated from FDA DailyMed, MedlinePlus, WHO Essential Medicines, and BNF references)',
  };
}
