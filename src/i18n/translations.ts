export type Lang = 'bn' | 'en';

export type ModuleId = 'pascal' | 'torricelli' | 'weather';

export interface TranslationDict {
  studioTitle: string;
  reset: string;
  tabs: {
    pascal: string;
    pascalShort: string;
    torricelli: string;
    torricelliShort: string;
    weather: string;
    weatherShort: string;
  };
  module1: {
    heading: string;
    subheading: string;
    controlsTitle: string;
    inputForce: string;
    rightLoadMass: string;
    inputStroke: string;
    smallDiam: string;
    largeDiam: string;
    balanceAction: string;
    dragHint: string;
    presetBike: string;
    presetCar: string;
    presetTruck: string;
    presetsTitle: string;
    telemetryTitle: string;
    transmittedPressure: string;
    mechanicalAdvantage: string;
    outputForce: string;
    chosenLoadWeight: string;
    minRequiredForce: string;
    leftDisplacement: string;
    outputLift: string;
    statusLifting: string;
    statusBalanced: string;
    statusSinking: string;
    workConservationTitle: string;
    inputWork: string;
    outputWork: string;
    workConservedBadge: string;
    workNote: string;
    equationTitle: string;
    pascalsPrinciple: string;
    canvasLabels: {
      smallPiston: string;
      largePiston: string;
      hydraulicOil: string;
      dragHandle: string;
      pressureGauge: string;
      equalPressureNote: string;
      loadLabel: string;
      liftingUp: string;
      sinkingDown: string;
      inEquilibrium: string;
    };
  };
  module2: {
    heading: string;
    subheading: string;
    modeA: string;
    modeB: string;
    controlsTitle: string;
    altitudeLabel: string;
    tiltAngleLabel: string;
    fluidLabel: string;
    mercury: string;
    water: string;
    presetsTitle: string;
    presetSeaLevel: string;
    presetDarjeeling: string;
    presetEverest: string;
    presetJet: string;
    canControlsTitle: string;
    vacuumLevelLabel: string;
    pumpOnce: string;
    autoEvacuate: string;
    stopEvacuate: string;
    refillCan: string;
    telemetryTitle: string;
    converterTitle: string;
    hydrostaticTitle: string;
    verticalHeight: string;
    slantedLength: string;
    invarianceNote: string;
    tubeFullNote: string;
    waterWarning: string;
    canTelemetryTitle: string;
    externalPressure: string;
    internalPressure: string;
    netCrushPressure: string;
    netCrushForce: string;
    canIntact: string;
    canBuckling: string;
    canCrushed: string;
    canExplanation: string;
    canvasLabels: {
      torricelliVacuum: string;
      atmosphericPressure: string;
      laserLevel: string;
      altitudeProfile: string;
      mercuryTrough: string;
      waterTrough: string;
      buildingScale: string;
      humanScale: string;
      vacuumPump: string;
      sealedCan: string;
      airMolecules: string;
    };
  };
  module3: {
    heading: string;
    subheading: string;
    controlsTitle: string;
    scenariosTitle: string;
    scenarioGradualDrop: string;
    scenarioGradualDropSub: string;
    scenarioSuddenDrop: string;
    scenarioSuddenDropSub: string;
    scenarioGradualRise: string;
    scenarioGradualRiseSub: string;
    scenarioSuddenRise: string;
    scenarioSuddenRiseSub: string;
    manualRateLabel: string;
    pauseSim: string;
    resumeSim: string;
    telemetryTitle: string;
    currentPressure: string;
    pressureTrend: string;
    humidityLabel: string;
    airDensityLabel: string;
    windSpeedLabel: string;
    forecastTitle: string;
    molecularPhysicsTitle: string;
    dryAirMass: string;
    vaporMass: string;
    molecularNote: string;
    forecasts: {
      rain: {
        title: string;
        status: string;
        detail: string;
        mechanism: string;
      };
      storm: {
        title: string;
        status: string;
        detail: string;
        mechanism: string;
      };
      clear: {
        title: string;
        status: string;
        detail: string;
        mechanism: string;
      };
      gusty: {
        title: string;
        status: string;
        detail: string;
        mechanism: string;
      };
      steady: {
        title: string;
        status: string;
        detail: string;
        mechanism: string;
      };
    };
    canvasLabels: {
      skyWindow: string;
      barometerColumn: string;
      historyChart: string;
      timeAxis: string;
      stormBand: string;
      rainBand: string;
      normalBand: string;
      fairBand: string;
      now: string;
      moistureInset: string;
    };
  };
}

export const TRANSLATIONS: Record<Lang, TranslationDict> = {
  bn: {
    studioTitle: 'প্যাসকেলের সূত্র, বায়ুমণ্ডলীয় চাপ ও টরিসেলির পরীক্ষা ল্যাব',
    reset: 'রিসেট',
    tabs: {
      pascal: 'মডিউল ১: প্যাসকেলের সূত্র ও হাইড্রোলিক প্রেস',
      pascalShort: '১. প্যাসকেলের সূত্র',
      torricelli: 'মডিউল ২: টরিসেলির পরীক্ষা ও উচ্চতায় বায়ুচাপ',
      torricelliShort: '২. টরিসেলির পরীক্ষা',
      weather: 'মডিউল ৩: বায়ুচাপ ও আবহাওয়ার পূর্বাভাস',
      weatherShort: '৩. আবহাওয়ার পূর্বাভাস',
    },
    module1: {
      heading: 'প্যাসকেলের সূত্র ও বলবৃদ্ধিকরণ নীতি',
      subheading:
        'বাম পিস্টনে প্রযুক্ত বল (F₁) ও ডান পিস্টনে রাখা ওজন (W) স্বাধীনভাবে পরিবর্তন করুন—লব্ধ বল F₂ ওজনের চেয়ে বেশি হলে ওজন ওপরে উঠবে, কম হলে নিচে নেমে যাবে।',
      controlsTitle: 'হাইড্রোলিক প্রেস নিয়ন্ত্রণ',
      inputForce: 'বাম পিস্টনে প্রযুক্ত বল (F₁)',
      rightLoadMass: 'ডান পিস্টনের ভার / ভর (m)',
      inputStroke: 'সর্বোচ্চ সরণ সীমা (l₁ max)',
      smallDiam: 'ছোট পিস্টনের ব্যাস (d₁)',
      largeDiam: 'বড় পিস্টনের ব্যাস (d₂)',
      balanceAction: 'সাম্যাবস্থায় থামান (F₂ = W)',
      dragHint: 'ক্যানভাসে বাম পিস্টনটি ধরে যেকোনো উচ্চতায় টেনে রাখুন',
      presetsTitle: 'ডান পাশের ওজন বেছে নিন',
      presetBike: 'ব্লক (২৫০ কেজি)',
      presetCar: 'সেডান কার (১,০০০ কেজি)',
      presetTruck: 'ভারী লোড (২,২০০ কেজি)',
      telemetryTitle: 'লাইভ গণনা ও সরণ বিশ্লেষণ',
      transmittedPressure: 'বাম চাপ (P₁)',
      mechanicalAdvantage: 'বলবৃদ্ধিকরণ গুণক (A₂/A₁)',
      outputForce: 'লব্ধ ঊর্ধ্বমুখী বল (F₂)',
      chosenLoadWeight: 'ডান পাশের ওজন (W = mg)',
      minRequiredForce: 'তুলতে ন্যূনতম F₁ প্রয়োজন',
      leftDisplacement: 'বাম পিস্টনের সরণ (l₁)',
      outputLift: 'ডান পিস্টনের সরণ (l₂)',
      statusLifting: '▲ উত্তোলন হচ্ছে (F₂ > W)',
      statusBalanced: '● সাম্যাবস্থায় একই উচ্চতায় (F₂ = W)',
      statusSinking: '▼ ওজন বেশি, নিচে নামছে (F₂ < W)',
      workConservationTitle: 'কাজের নিত্যতা: W₁ = W₂ (সর্বদা ধ্রুবক)',
      inputWork: 'বাম কাজ (W₁ = F₁·|l₁|)',
      outputWork: 'ডান কাজ (W₂ = F₂·|l₂|)',
      workConservedBadge: 'ধ্রুবক (W₁ = W₂) ✓',
      workNote:
        'সাম্যাবস্থা রেখা থেকে যেকোনো সরণে বল F₂ যত গুণ বাড়ে, সরণ l₂ ঠিক তত গুণ কমে—তাই কৃতকাজ W₁ = W₂ সর্বদা সমান থাকে।',
      equationTitle: 'ধাপে ধাপে সমীকরণ প্রতিস্থাপন',
      pascalsPrinciple: 'প্যাসকেলের সূত্র: F₂ = F₁ × (A₂/A₁) বনাম W = mg',
      canvasLabels: {
        smallPiston: 'ছোট পিস্টন (A₁)',
        largePiston: 'বড় পিস্টন (A₂)',
        hydraulicOil: 'অসংকোচনীয় হাইড্রোলিক তরল',
        dragHandle: 'টানুন',
        pressureGauge: 'চাপ মিটার',
        equalPressureNote: 'সাম্যাবস্থায় (F₂ = W) উভয় পিস্টন একই অনুভূমিক রেখায় থাকে · সেখান থেকেই সরণ হয়',
        loadLabel: 'ওজন',
        liftingUp: 'ওপরে উঠছে ↑',
        sinkingDown: 'নিচে নামছে ↓',
        inEquilibrium: 'সাম্যাবস্থা রেখা (l₁=0, l₂=0)',
      },
    },
    module2: {
      heading: 'টরিসেলির পরীক্ষা ও উচ্চতায় বায়ুচাপ',
      subheading:
        'সমুদ্রপৃষ্ঠে বায়ুমণ্ডলের চাপ ৭৬ সেমি পারদ স্তম্ভকে ধরে রাখে। নল হেলালেও উল্লম্ব উচ্চতা h অপরিবর্তিত থাকে, তবে উচ্চতা বাড়লে বায়ুচাপ কমে।',
      modeA: 'ক. টরিসেলির ব্যারোমিটার ও উচ্চতা',
      modeB: 'খ. বায়ুশূন্য টিনের কৌটা চ্যাপ্টা হওয়া',
      controlsTitle: 'ব্যারোমিটার ও উচ্চতা নিয়ন্ত্রণ',
      altitudeLabel: 'সমুদ্রপৃষ্ঠ থেকে উচ্চতা (z)',
      tiltAngleLabel: 'নলের আনত কোণ (θ)',
      fluidLabel: 'ব্যারোমিটারের তরল',
      mercury: 'পারদ (Hg · 13,600 kg/m³)',
      water: 'পানি (H₂O · 1,000 kg/m³)',
      presetsTitle: 'উচ্চতার অবস্থান',
      presetSeaLevel: 'সমুদ্রপৃষ্ঠ (০ মি)',
      presetDarjeeling: 'দার্জিলিং (২,০৪২ মি)',
      presetEverest: 'এভারেস্ট (৮,৮৪৮ মি)',
      presetJet: 'বিমান উচ্চতা (১০,০০০ মি)',
      canControlsTitle: 'ভ্যাকুয়াম পাম্প নিয়ন্ত্রণ',
      vacuumLevelLabel: 'ভেতরের বাতাস নিষ্কাশন (%)',
      pumpOnce: 'এক ধাপ বাতাস বের করুন',
      autoEvacuate: 'ভ্যাকুয়াম পাম্প চালান',
      stopEvacuate: 'পাম্প থামান',
      refillCan: 'বাতাস ভরে কৌটা স্বাভাবিক করুন',
      telemetryTitle: 'বায়ুমণ্ডলীয় চাপ ও গণনা',
      converterTitle: 'চাপের একক রূপান্তর',
      hydrostaticTitle: 'তরল স্তম্ভের সমীকরণ (P = hρg)',
      verticalHeight: 'উল্লম্ব উচ্চতা (h)',
      slantedLength: 'নল বরাবর দৈর্ঘ্য (L = h/cos θ)',
      invarianceNote:
        'নল θ কোণে হেলালে পারদের তির্যক দৈর্ঘ্য L বাড়ে, কিন্তু লেজার রেখা বরাবর উল্লম্ব উচ্চতা h ঠিক একই থাকে।',
      tubeFullNote:
        'সতর্কতা: অতি আনত অবস্থায় তরল নলের শীর্ষ স্পর্শ করেছে—টরিসেলির শূন্যস্থান বিলুপ্ত হয়েছে।',
      waterWarning:
        'পানির ঘনত্ব পারদের চেয়ে ১৩.৬ গুণ কম হওয়ায় সমুদ্রপৃষ্ঠে প্রায় ১০.৩৪ মিটার (৩ তলা ভবনের সমান) দীর্ঘ নল প্রয়োজন!',
      canTelemetryTitle: 'কৌটার ওপর নিট বায়ুচাপ',
      externalPressure: 'বাহ্যিক বায়ুচাপ (P_atm)',
      internalPressure: 'অভ্যন্তরীণ চাপ (P_in)',
      netCrushPressure: 'নিট পীড়ন চাপ (ΔP)',
      netCrushForce: 'মোট চূর্ণকারী বল (F_net)',
      canIntact: '● স্বাভাবিক (চাপ সাম্যাবস্থায়)',
      canBuckling: '▲ দুমড়ে যাচ্ছে (বাহ্যিক চাপ প্রবল)',
      canCrushed: '✖ সম্পূর্ণ চ্যাপ্টা (ভ্যাকুয়াম প্রভাব)',
      canExplanation:
        'ভেতরের বাতাস বের করে দিলে বহির্মুখী চাপ প্রায় শূন্য হয়; তখন চারপাশের ১.০১৩ × ১০⁵ Pa বায়ুচাপ কৌটাটিকে ভেতরের দিকে দুমড়ে দেয়।',
      canvasLabels: {
        torricelliVacuum: 'টরিসেলির শূন্যস্থান (P ≈ 0)',
        atmosphericPressure: 'বায়ুমণ্ডলীয় চাপ (P_atm)',
        laserLevel: 'উল্লম্ব উচ্চতা h (স্থির)',
        altitudeProfile: 'উচ্চতা ও বায়ুঘনত্ব',
        mercuryTrough: 'পারদ পাত্র',
        waterTrough: 'পানির পাত্র',
        buildingScale: '৩-তলা ভবন (১০.৫ মি)',
        humanScale: 'মানুষ (১.৭ মি)',
        vacuumPump: 'ভ্যাকুয়াম পাম্প',
        sealedCan: 'আবদ্ধ ধাতব কৌটা',
        airMolecules: 'বায়ু অণু',
      },
    },
    module3: {
      heading: 'বায়ুচাপের পরিবর্তন ও আবহাওয়ার পূর্বাভাস',
      subheading:
        'ব্যারোমিটারের পারদ স্তম্ভের উত্থান-পতনের হার বিশ্লেষণ করে জলীয় বাষ্প, বায়ুপ্রবাহ ও আসন্ন আবহাওয়ার পূর্বাভাস নির্ণয়।',
      controlsTitle: 'আবহাওয়া ও চাপ প্রবণতা',
      scenariosTitle: 'এক-ক্লিকে আবহাওয়ার দৃশ্যপট',
      scenarioGradualDrop: 'ধীরে ধীরে পারদ নামা → বৃষ্টি',
      scenarioGradualDropSub: 'আর্দ্রতা বৃদ্ধি · হালকা বায়ু',
      scenarioSuddenDrop: 'হঠাৎ দ্রুত পারদ নামা → ঝড়',
      scenarioSuddenDropSub: 'গভীর নিম্নচাপ · তীব্র ঘূর্ণিবায়ু',
      scenarioGradualRise: 'ধীরে ধীরে পারদ ওঠা → পরিষ্কার আকাশ',
      scenarioGradualRiseSub: 'শুষ্ক ও ভারী বায়ু · রোদেলা দিন',
      scenarioSuddenRise: 'হঠাৎ দ্রুত পারদ ওঠা → শুষ্ক দমকা হাওয়া',
      scenarioSuddenRiseSub: 'উচ্চচাপের ধাক্কা · প্রবল শুষ্ক বাতাস',
      manualRateLabel: 'চাপ পরিবর্তনের হার (ΔP/Δt)',
      pauseSim: 'সময় থামান',
      resumeSim: 'সময় চালান',
      telemetryTitle: 'আবহাওয়া টেলিমেট্রি',
      currentPressure: 'বর্তমান বায়ুচাপ',
      pressureTrend: 'চাপের প্রবণতা (৬ ঘণ্টায়)',
      humidityLabel: 'আপেক্ষিক আর্দ্রতা',
      airDensityLabel: 'বায়ুর ঘনত্ব',
      windSpeedLabel: 'বাতাসের বেগ',
      forecastTitle: 'আবহাওয়ার পূর্বাভাস',
      molecularPhysicsTitle: 'আর্দ্র বাতাস কেন হালকা?',
      dryAirMass: 'শুষ্ক বায়ু (N₂, O₂)',
      vaporMass: 'জলীয় বাষ্প (H₂O)',
      molecularNote:
        'জলীয় বাষ্পের আণবিক ভর (১৮ g/mol) শুষ্ক বায়ুর (≈ ২৯ g/mol) চেয়ে কম। তাই বাতাসে জলীয় বাষ্প বাড়লে বায়ু হালকা হয়ে বায়ুচাপ ধীরে ধীরে কমে যায়।',
      forecasts: {
        rain: {
          title: 'বৃষ্টির সম্ভাবনা',
          status: '▼ ধীরে চাপ কমছে',
          detail: 'বাতাসে জলীয় বাষ্প বাড়ছে এবং মেঘ ঘনীভূত হচ্ছে। কয়েক ঘণ্টার মধ্যে বৃষ্টি হতে পারে।',
          mechanism: 'হালকা আর্দ্র বায়ু ওপরে উঠে ঘনীভূত হয়ে বৃষ্টিমেঘ সৃষ্টি করছে।',
        },
        storm: {
          title: 'প্রবল ঝড় / ঘূর্ণিঝড়ের পূর্বাভাস',
          status: '▼▼ দ্রুত চাপ পতন',
          detail: 'গভীর নিম্নচাপ সৃষ্টি হয়েছে। চারপাশ থেকে তীব্র বেগে বাতাস ছুটে এসে ঝড়ো আবহাওয়া তৈরি করছে।',
          mechanism: 'অতি দ্রুত চাপের পার্থক্য শক্তিশালী বায়ুপ্রবাহ ও বজ্রঝড় তৈরি করে।',
        },
        clear: {
          title: 'পরিষ্কার ও শুষ্ক আবহাওয়া',
          status: '▲ ধীরে চাপ বাড়ছে',
          detail: 'জলীয় বাষ্প সরে গিয়ে শুষ্ক ও ঘন বায়ু প্রবেশ করছে। আকাশ পরিষ্কার ও রোদেলা থাকবে।',
          mechanism: 'উচ্চচাপ অঞ্চলে ভারী শুষ্ক বায়ু নিচে নেমে আসায় মেঘ জমতে পারে না।',
        },
        gusty: {
          title: 'শুষ্ক দমকা হাওয়া',
          status: '▲▲ দ্রুত চাপ বৃদ্ধি',
          detail: 'প্রবল উচ্চচাপের ঢেউ বাতাসকে বাইরের দিকে ঠেলছে। বৃষ্টি ছাড়াই জোরালো শুষ্ক ঝোড়ো বাতাস বইবে।',
          mechanism: 'হঠাৎ উচ্চচাপ বৃদ্ধির ফলে খাঁড়া চাপ-ঢাল সৃষ্টি হয়ে দমকা হাওয়া বয়।',
        },
        steady: {
          title: 'স্থিতিশীল স্বাভাবিক আবহাওয়া',
          status: '● চাপ স্থিতিশীল',
          detail: 'বায়ুমণ্ডলীয় চাপ প্রায় ৭৬ সেমি পারদের কাছাকাছি স্থির রয়েছে। আবহাওয়া শান্ত ও আরামদায়ক।',
          mechanism: 'বাতাসে জলীয় বাষ্প ও চাপের উল্লেখযোগ্য পরিবর্তন নেই।',
        },
      },
      canvasLabels: {
        skyWindow: 'লাইভ বায়ুমণ্ডলীয় দৃশ্য',
        barometerColumn: 'পারদ ব্যারোমিটার',
        historyChart: '২৪ ঘণ্টার বায়ুচাপ লেখচিত্র (cmHg বনাম সময়)',
        timeAxis: 'সময় (ঘণ্টা)',
        stormBand: 'ঝড় (<73.5)',
        rainBand: 'বৃষ্টি (73.5–75.4)',
        normalBand: 'স্বাভাবিক',
        fairBand: 'পরিষ্কার (>76.6)',
        now: 'বর্তমান',
        moistureInset: 'বায়ু অণুর অনুপাত',
      },
    },
  },
  en: {
    studioTitle: "Pascal's Law, Atmospheric Pressure & Torricelli Lab",
    reset: 'Reset',
    tabs: {
      pascal: "Module 1: Pascal's Law & Hydraulic Press",
      pascalShort: "1. Pascal's Law",
      torricelli: "Module 2: Torricelli's Barometer & Altitude",
      torricelliShort: '2. Torricelli Lab',
      weather: 'Module 3: Barometric Trends & Weather',
      weatherShort: '3. Weather Trends',
    },
    module1: {
      heading: "Pascal's Law & Hydraulic Force Multiplication",
      subheading:
        'Set the left input force (F₁) and the right platform load (W) independently—displacement responds naturally when F₂ exceeds or falls below the chosen weight.',
      controlsTitle: 'Hydraulic Press Controls',
      inputForce: 'Left Input Force (F₁)',
      rightLoadMass: 'Right Platform Load (m)',
      inputStroke: 'Max Stroke Limit (l₁ max)',
      smallDiam: 'Small Piston Diameter (d₁)',
      largeDiam: 'Large Piston Diameter (d₂)',
      balanceAction: 'Hold Equilibrium (F₂ = W)',
      dragHint: 'Drag the left piston handle directly to move smoothly',
      presetsTitle: 'Choose Right Load Weight',
      presetBike: 'Crate (250 kg)',
      presetCar: 'Sedan (1,000 kg)',
      presetTruck: 'Heavy (2,200 kg)',
      telemetryTitle: 'Live Force & Displacement',
      transmittedPressure: 'Left Pressure (P₁)',
      mechanicalAdvantage: 'Force Multiplier (A₂/A₁)',
      outputForce: 'Hydraulic Lift Force (F₂)',
      chosenLoadWeight: 'Chosen Load Weight (W)',
      minRequiredForce: 'Min F₁ Needed to Lift',
      leftDisplacement: 'Left Displacement (l₁)',
      outputLift: 'Right Displacement (l₂)',
      statusLifting: '▲ Lifting Load (F₂ > W)',
      statusBalanced: '● Level Equilibrium (F₂ = W)',
      statusSinking: '▼ Too Heavy — Sinking (F₂ < W)',
      workConservationTitle: 'Work Conservation: W₁ = W₂ (Constant)',
      inputWork: 'Input Work (W₁ = F₁·|l₁|)',
      outputWork: 'Output Work (W₂ = F₂·|l₂|)',
      workConservedBadge: 'Constant (W₁ = W₂) ✓',
      workNote:
        'From the shared equilibrium level, F₂ multiplies and l₂ scales inversely by A₂/A₁—keeping hydraulic work W₁ = W₂ identical.',
      equationTitle: 'Step-by-Step Substitution',
      pascalsPrinciple: "Pascal's Law: F₂ = F₁ × (A₂/A₁) vs W = mg",
      canvasLabels: {
        smallPiston: 'Input Piston (A₁)',
        largePiston: 'Output Platform (A₂)',
        hydraulicOil: 'Incompressible Hydraulic Oil',
        dragHandle: 'Drag',
        pressureGauge: 'Manifold Gauge',
        equalPressureNote: 'At equilibrium (F₂ = W) both pistons sit on the same horizontal level',
        loadLabel: 'Load',
        liftingUp: 'Lifting ↑',
        sinkingDown: 'Sinking ↓',
        inEquilibrium: 'Equilibrium Level (l₁=0, l₂=0)',
      },
    },
    module2: {
      heading: "Torricelli's Barometer & Altitude Pressure Lab",
      subheading:
        'Atmospheric pressure at sea level supports a 76 cm vertical mercury column. Tilting changes slanted length but preserves vertical height h, while altitude reduces pressure.',
      modeA: "A. Torricelli's Barometer & Altitude",
      modeB: 'B. Evacuated Can Crushing Demo',
      controlsTitle: 'Barometer & Altitude Controls',
      altitudeLabel: 'Altitude Above Sea Level (z)',
      tiltAngleLabel: 'Tube Tilt Angle (θ)',
      fluidLabel: 'Barometer Fluid',
      mercury: 'Mercury (Hg · 13,600 kg/m³)',
      water: 'Water (H₂O · 1,000 kg/m³)',
      presetsTitle: 'Altitude Presets',
      presetSeaLevel: 'Sea Level (0 m)',
      presetDarjeeling: 'Darjeeling (2,042 m)',
      presetEverest: 'Mt. Everest (8,848 m)',
      presetJet: 'Jet Cruise (10,000 m)',
      canControlsTitle: 'Vacuum Pump Controls',
      vacuumLevelLabel: 'Internal Air Evacuated (%)',
      pumpOnce: 'Pump One Stroke',
      autoEvacuate: 'Run Vacuum Pump',
      stopEvacuate: 'Stop Pump',
      refillCan: 'Refill Air & Restore Can',
      telemetryTitle: 'Atmospheric Telemetry',
      converterTitle: 'Live Pressure Converter',
      hydrostaticTitle: 'Hydrostatic Column (P = hρg)',
      verticalHeight: 'Vertical Height (h)',
      slantedLength: 'Slanted Length (L = h/cos θ)',
      invarianceNote:
        'Tilting by θ increases slanted column length L, yet the horizontal laser confirms vertical height h remains strictly unchanged.',
      tubeFullNote:
        'Notice: At this tilt angle the liquid reaches the sealed top and the Torricelli vacuum disappears.',
      waterWarning:
        'Because water is 13.6× less dense than mercury, a sea-level water barometer demands an impractical 10.34 m (~3-story) glass tube!',
      canTelemetryTitle: 'Crushing Force Analysis',
      externalPressure: 'External Air Pressure (P_atm)',
      internalPressure: 'Internal Can Pressure (P_in)',
      netCrushPressure: 'Net Crushing Pressure (ΔP)',
      netCrushForce: 'Total Crushing Force (F_net)',
      canIntact: '● Balanced (Can Intact)',
      canBuckling: '▲ Buckling Under Pressure',
      canCrushed: '✖ Crushed Inward',
      canExplanation:
        'Pumping out internal air eliminates outward counter-pressure, allowing the ambient 101.3 kPa atmosphere to crush the metal walls inward.',
      canvasLabels: {
        torricelliVacuum: 'Torricelli Vacuum (P ≈ 0)',
        atmosphericPressure: 'Atmospheric Pressure (P_atm)',
        laserLevel: 'Constant Vertical Height h',
        altitudeProfile: 'Altitude & Air Density',
        mercuryTrough: 'Mercury Reservoir',
        waterTrough: 'Water Reservoir',
        buildingScale: '3-Story Building (10.5 m)',
        humanScale: 'Human (1.7 m)',
        vacuumPump: 'Vacuum Pump',
        sealedCan: 'Sealed Metal Can',
        airMolecules: 'Air Molecules',
      },
    },
    module3: {
      heading: 'Barometric Trends & Weather Forecasting',
      subheading:
        'Link mercury column rate-of-change to water vapor molar mass, air density, and pressure gradients to predict rain, storms, clear skies, or gusty winds.',
      controlsTitle: 'Weather & Trend Controls',
      scenariosTitle: 'One-Click Weather Scenarios',
      scenarioGradualDrop: 'Gradual Drop → Rain',
      scenarioGradualDropSub: 'Rising moisture · Lighter air',
      scenarioSuddenDrop: 'Sudden Sharp Drop → Storm',
      scenarioSuddenDropSub: 'Deep low pressure · Rapid inflow',
      scenarioGradualRise: 'Gradual Rise → Clear Sky',
      scenarioGradualRiseSub: 'Dry dense air · Fair conditions',
      scenarioSuddenRise: 'Sudden Surge → Dry Gusts',
      scenarioSuddenRiseSub: 'High-pressure surge · Strong gusts',
      manualRateLabel: 'Pressure Rate of Change (ΔP/Δt)',
      pauseSim: 'Pause Timeline',
      resumeSim: 'Resume Timeline',
      telemetryTitle: 'Meteorological Readout',
      currentPressure: 'Current Pressure',
      pressureTrend: '6-Hour Trend (ΔP/6h)',
      humidityLabel: 'Relative Humidity',
      airDensityLabel: 'Air Density',
      windSpeedLabel: 'Wind Speed',
      forecastTitle: 'Official Forecast Summary',
      molecularPhysicsTitle: 'Why Humid Air Is Lighter',
      dryAirMass: 'Dry Air (N₂, O₂)',
      vaporMass: 'Water Vapor (H₂O)',
      molecularNote:
        'Water vapor (18 g/mol) is lighter than dry air (~29 g/mol). As humidity increases, water molecules displace heavier N₂/O₂ molecules, lowering local barometric pressure.',
      forecasts: {
        rain: {
          title: 'Rain Approaching',
          status: '▼ Gradual Pressure Drop',
          detail: 'Increasing water vapor lowers air density and builds rain-bearing clouds.',
          mechanism: 'Moist, buoyant air rises, cools adiabatically, and condenses into rain.',
        },
        storm: {
          title: 'Storm / Cyclone Warning',
          status: '▼▼ Sudden Sharp Plunge',
          detail: 'A deep low-pressure center pulls surrounding air rapidly inward, driving severe gusts and downpours.',
          mechanism: 'Steep horizontal pressure gradients accelerate air into intense cyclonic wind.',
        },
        clear: {
          title: 'Clear & Fair Weather',
          status: '▲ Gradual Pressure Rise',
          detail: 'Dry, dense air replaces moist air, suppressing cloud formation for bright sunny skies.',
          mechanism: 'Subsiding dry high-pressure air warms and prevents vertical condensation.',
        },
        gusty: {
          title: 'Dry Gusty Winds',
          status: '▲▲ Rapid Pressure Surge',
          detail: 'A strong high-pressure surge pushes dry air swiftly outward, creating brisk, gusty winds without rain.',
          mechanism: 'Rapid outward pressure-gradient force drives fast, dry surface gusts.',
        },
        steady: {
          title: 'Calm & Steady Conditions',
          status: '● Steady Barometer',
          detail: 'Barometric pressure holds near standard 76 cmHg with stable humidity and light breeze.',
          mechanism: 'Minimal pressure gradient keeps local weather balanced and calm.',
        },
      },
      canvasLabels: {
        skyWindow: 'Live Atmospheric Sky Window',
        barometerColumn: 'Mercury Column',
        historyChart: '24-Hour Barometric Pressure Graph (cmHg vs Time)',
        timeAxis: 'Time (Hours)',
        stormBand: 'Storm (<73.5)',
        rainBand: 'Rain (73.5–75.4)',
        normalBand: 'Normal',
        fairBand: 'Fair (>76.6)',
        now: 'Now',
        moistureInset: 'Air Composition',
      },
    },
  },
};
