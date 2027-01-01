/* =================== AFFIRMATION SETS FOR THE SUBLIMINALS ===================
   One set for each title in the catalog's "Subliminal Meditations" section, written for this app in plain present-tense
   statements, English and Marathi. They are NOT the words hidden in those recordings (those aren't published): they are
   new affirmations on each title's theme, for making your own subliminal or practising aloud.
   Wording about other people stays about your own heart and choices (free will is respected). Marathi uses forms that
   suit anyone ("… आहे", "मला … जाणवते"), since every profile can add a set.
   Shown on the Affirmations tab (English and मराठी in two sections); "Add as a group" copies a set into your
   affirmations as its own group, which the Subliminal maker can then use on its own (source "grp:<k>"). */
const AFF_SETS = [
  { k: 'sub-1', t: 'Alignment with God', mr: 'ईश्वराशी एकरूपता', icon: '🕉', l: [
    ['I am one with God, and God lives in my heart.', 'मी ईश्वराशी एकरूप आहे, आणि ईश्वर माझ्या हृदयात वास करतो.'],
    ['Every breath I take connects me to the Divine.', 'माझा प्रत्येक श्वास मला परमात्म्याशी जोडतो.'],
    ['My will and God\'s will move as one.', 'माझी इच्छा आणि ईश्वराची इच्छा एकच होऊन चालतात.'],
    ['I am guided, protected and loved at every moment.', 'प्रत्येक क्षणी मला मार्गदर्शन, संरक्षण आणि प्रेम मिळते.'],
    ['I trust the divine plan for my life completely.', 'माझ्या आयुष्यासाठीच्या ईश्वरी योजनेवर माझा पूर्ण विश्वास आहे.'],
    ['I hear my inner voice clearly and follow it with faith.', 'माझा अंतर्मनाचा आवाज मला स्पष्ट ऐकू येतो आणि मी श्रद्धेने तो पाळतो.'],
    ['I see God in every person and every living thing.', 'प्रत्येक व्यक्तीत आणि प्रत्येक जीवात मला ईश्वर दिसतो.'],
    ['My work is my worship, offered with love.', 'माझे काम हीच माझी पूजा आहे, प्रेमाने अर्पण केलेली.'],
    ['I rest in God\'s peace, deep and steady.', 'मी ईश्वराच्या खोल, स्थिर शांतीत विसावतो.'],
    ['I am a pure soul, a child of the Divine.', 'मी एक शुद्ध आत्मा आहे, परमात्म्याचे लेकरू आहे.']] },
  { k: 'sub-2', t: 'Releasing Old Energies', mr: 'जुन्या ऊर्जांचा त्याग', icon: '🍃', l: [
    ['I lovingly release everything that no longer serves me.', 'जे आता माझ्या उपयोगाचे नाही ते सर्व मी प्रेमाने सोडून देतो.'],
    ['Old hurts leave my body and mind with every breath out.', 'प्रत्येक उच्छ्वासाबरोबर जुन्या जखमा माझ्या शरीरातून आणि मनातून बाहेर पडतात.'],
    ['I forgive the past and set myself free.', 'मी भूतकाळाला क्षमा करतो आणि स्वतःला मुक्त करतो.'],
    ['I let go of fear, guilt and heaviness easily.', 'भीती, अपराधीपणा आणि जडपणा मी सहज सोडून देतो.'],
    ['My energy is light, fresh and new.', 'माझी ऊर्जा हलकी, ताजी आणि नवी आहे.'],
    ['I keep the lessons and release the pain.', 'मी धडे जपतो आणि वेदना सोडून देतो.'],
    ['Every cell of my body is cleared and renewed.', 'माझ्या शरीरातील प्रत्येक पेशी स्वच्छ आणि नवीन होते.'],
    ['I make space for joy, love and new blessings.', 'आनंद, प्रेम आणि नव्या आशीर्वादांसाठी मी जागा करतो.'],
    ['I am at peace with everything that has happened.', 'जे काही घडले त्या सर्वांशी मी शांत आहे.'],
    ['Today I begin again, clean and whole.', 'आज मी पुन्हा सुरुवात करतो, निर्मळ आणि पूर्ण.']] },
  { k: 'sub-3', t: 'Sacred Union', mr: 'पवित्र मिलन', icon: '💞', l: [
    ['My heart is open to sacred, divine love.', 'माझे हृदय पवित्र, दैवी प्रेमासाठी उघडे आहे.'],
    ['I honour the divine masculine and divine feminine within me.', 'माझ्यातील दैवी पुरुषतत्त्व आणि दैवी स्त्रीतत्त्व यांचा मी सन्मान करतो.'],
    ['Inner balance creates outer harmony in my relationships.', 'आतले संतुलन माझ्या नात्यांत बाहेरची सुसंवादिता निर्माण करते.'],
    ['I give and receive love freely and safely.', 'मी प्रेम मोकळेपणाने आणि सुरक्षितपणे देतो आणि घेतो.'],
    ['My union is built on truth, respect and devotion.', 'माझे मिलन सत्य, आदर आणि समर्पण यांवर उभे आहे.'],
    ['Love flows between us with ease and joy.', 'आमच्यात प्रेम सहज आणि आनंदाने वाहते.'],
    ['We support each other\'s growth and freedom.', 'आम्ही एकमेकांच्या प्रगतीला आणि स्वातंत्र्याला आधार देतो.'],
    ['Our bond is blessed by the Divine.', 'आमचे नाते परमात्म्याने आशीर्वादित आहे.'],
    ['I am whole within myself, and I share that wholeness.', 'मी स्वतःमध्ये पूर्ण आहे, आणि ती पूर्णता मी वाटून घेतो.'],
    ['Sacred love unfolds in perfect divine timing.', 'पवित्र प्रेम योग्य ईश्वरी वेळेत उलगडते.']] },
  { k: 'sub-4', t: 'High Frequency Activation', mr: 'उच्च स्पंदन जागृती', icon: '✨', l: [
    ['My vibration rises higher every day.', 'माझे स्पंदन दररोज अधिक उंचावते.'],
    ['I choose love, gratitude and joy in every moment.', 'प्रत्येक क्षणी मी प्रेम, कृतज्ञता आणि आनंद निवडतो.'],
    ['My body is full of light and vital energy.', 'माझे शरीर प्रकाशाने आणि चैतन्याने भरलेले आहे.'],
    ['I stay calm and bright, whatever is around me.', 'आजूबाजूला काहीही असले तरी मी शांत आणि तेजस्वी राहतो.'],
    ['My thoughts are positive, clear and uplifting.', 'माझे विचार सकारात्मक, स्पष्ट आणि उन्नत करणारे आहेत.'],
    ['I attract people and situations that match my light.', 'माझ्या प्रकाशाशी जुळणारी माणसे आणि परिस्थिती मी आकर्षित करतो.'],
    ['Every cell of my body vibrates with health and happiness.', 'माझ्या शरीराची प्रत्येक पेशी आरोग्य आणि आनंदाने स्पंदित होते.'],
    ['I am awake, aware and fully alive.', 'मी जागृत, सजग आणि पूर्णपणे जिवंत आहे.'],
    ['My presence brings peace to everyone I meet.', 'मला भेटणाऱ्या प्रत्येकाला माझ्या उपस्थितीने शांती मिळते.'],
    ['I live in the highest version of myself.', 'मी माझ्या सर्वोच्च रूपात जगतो.']] },
  { k: 'sub-5', t: 'DM DF Alignment Frequency Activation', mr: 'दैवी पुरुष-स्त्री तत्त्व संतुलन', icon: '☯', l: [
    ['My divine masculine and divine feminine are in perfect balance.', 'माझे दैवी पुरुषतत्त्व आणि दैवी स्त्रीतत्त्व परिपूर्ण संतुलनात आहेत.'],
    ['I act with strength and receive with grace.', 'मी सामर्थ्याने कृती करतो आणि सहजतेने स्वीकारतो.'],
    ['My logic and my intuition work together.', 'माझी तर्कबुद्धी आणि माझी अंतःप्रेरणा एकत्र काम करतात.'],
    ['I am both protective and gentle.', 'मी संरक्षक आणि कोमल दोन्ही आहे.'],
    ['I honour my feelings and act with clarity.', 'मी माझ्या भावनांचा सन्मान करतो आणि स्पष्टतेने कृती करतो.'],
    ['Inner harmony flows into my closest relationship.', 'आतली सुसंवादिता माझ्या सर्वात जवळच्या नात्यात वाहते.'],
    ['I lead with love and follow with trust.', 'मी प्रेमाने नेतृत्व करतो आणि विश्वासाने अनुसरतो.'],
    ['The energies within me are healed and united.', 'माझ्यातील ऊर्जा बरी झाल्या आहेत आणि एकरूप आहेत.'],
    ['I attract balanced, conscious love.', 'मी संतुलित, जागरूक प्रेम आकर्षित करतो.'],
    ['I am complete, steady and at peace.', 'मी पूर्ण, स्थिर आणि शांत आहे.']] },
  { k: 'sub-6', t: 'Complete Cleansing Package', mr: 'संपूर्ण शुद्धीकरण', icon: '💧', l: [
    ['My body, mind and energy are cleansed completely.', 'माझे शरीर, मन आणि ऊर्जा पूर्णपणे शुद्ध होतात.'],
    ['Divine light washes through me from head to toe.', 'दैवी प्रकाश माझ्या डोक्यापासून पायापर्यंत वाहत मला स्वच्छ करतो.'],
    ['Every negative thought dissolves and leaves me.', 'प्रत्येक नकारात्मक विचार विरघळून माझ्यातून निघून जातो.'],
    ['My home is clean, light and filled with peace.', 'माझे घर स्वच्छ, हलके आणि शांतीने भरलेले आहे.'],
    ['I release every energy that is not mine.', 'जी ऊर्जा माझी नाही ती सर्व मी सोडून देतो.'],
    ['My aura is bright, clear and strong.', 'माझे आभामंडल तेजस्वी, स्वच्छ आणि बळकट आहे.'],
    ['I am free from old patterns and habits.', 'मी जुन्या सवयी आणि ठशांपासून मुक्त आहे.'],
    ['Pure water, pure food and pure thoughts nourish me.', 'शुद्ध पाणी, शुद्ध अन्न आणि शुद्ध विचार माझे पोषण करतात.'],
    ['My heart is clear, and love flows through it.', 'माझे हृदय निर्मळ आहे, आणि त्यातून प्रेम वाहते.'],
    ['I feel fresh, light and new.', 'मला ताजे, हलके आणि नवे वाटते.']] },
  { k: 'sub-7', t: 'Special Protection', mr: 'विशेष संरक्षण', icon: '🛡', l: [
    ['I am surrounded by divine protection at all times.', 'मी सदैव दैवी संरक्षणाने वेढलेला आहे.'],
    ['Only love and goodness can reach me.', 'फक्त प्रेम आणि चांगुलपणाच माझ्यापर्यंत पोहोचू शकतात.'],
    ['My family and home are safe and protected.', 'माझे कुटुंब आणि घर सुरक्षित आणि संरक्षित आहे.'],
    ['I travel safely wherever I go.', 'मी जिथे जाईन तिथे सुरक्षित प्रवास करतो.'],
    ['My mind is strong and cannot be shaken.', 'माझे मन बळकट आहे आणि ते डळमळू शकत नाही.'],
    ['I trust my inner guidance to keep me safe.', 'मला सुरक्षित ठेवण्यासाठी मी माझ्या आतल्या मार्गदर्शनावर विश्वास ठेवतो.'],
    ['Negative energy returns to the light, changed into love.', 'नकारात्मक ऊर्जा प्रेमात बदलून प्रकाशाकडे परत जाते.'],
    ['I am calm, fearless and steady.', 'मी शांत, निर्भय आणि स्थिर आहे.'],
    ['God walks with me, day and night.', 'दिवस-रात्र ईश्वर माझ्यासोबत चालतो.'],
    ['I am safe, I am loved, I am protected.', 'मी सुरक्षित आहे, मी प्रिय आहे, मी संरक्षित आहे.']] },
  { k: 'sub-8', t: 'Light Code Transmission', mr: 'प्रकाश संकेत संचार', icon: '🌟', l: [
    ['I receive divine light into every part of my being.', 'मी माझ्या अस्तित्वाच्या प्रत्येक भागात दैवी प्रकाश स्वीकारतो.'],
    ['Light flows through me and out into the world.', 'प्रकाश माझ्यातून वाहत जगात पसरतो.'],
    ['My mind opens to higher wisdom easily.', 'माझे मन उच्च ज्ञानासाठी सहज उघडते.'],
    ['I understand what I need to know, at the right time.', 'जे जाणणे आवश्यक आहे ते मला योग्य वेळी समजते.'],
    ['My body absorbs light and becomes healthier each day.', 'माझे शरीर प्रकाश शोषून घेते आणि दररोज अधिक निरोगी होते.'],
    ['I am a clear channel of love and light.', 'मी प्रेम आणि प्रकाशाचा निर्मळ वाहक आहे.'],
    ['My intuition grows stronger and clearer.', 'माझी अंतःप्रेरणा अधिक बळकट आणि स्पष्ट होते.'],
    ['I integrate new energy gently and calmly.', 'मी नवी ऊर्जा हळुवारपणे आणि शांतपणे आत्मसात करतो.'],
    ['My light helps others remember their own light.', 'माझा प्रकाश इतरांना त्यांचा स्वतःचा प्रकाश आठवायला मदत करतो.'],
    ['I shine brightly and peacefully.', 'मी तेजस्वीपणे आणि शांतपणे प्रकाशतो.']] },
  { k: 'sub-9', t: 'Sacred Codes', mr: 'पवित्र संकेत', icon: '🔱', l: [
    ['The sacred wisdom within me awakens now.', 'माझ्यातील पवित्र ज्ञान आता जागृत होते.'],
    ['I remember who I truly am: a divine soul.', 'मी खरोखर कोण आहे हे मला आठवते: एक दैवी आत्मा.'],
    ['My life follows a sacred, meaningful path.', 'माझे जीवन पवित्र, अर्थपूर्ण मार्गावरून चालते.'],
    ['Every sign I need appears at the right moment.', 'मला हवा असलेला प्रत्येक संकेत योग्य क्षणी दिसतो.'],
    ['I honour the sacred in ordinary moments.', 'सामान्य क्षणांतील पावित्र्याचा मी सन्मान करतो.'],
    ['My prayers are heard and answered with love.', 'माझ्या प्रार्थना ऐकल्या जातात आणि प्रेमाने उत्तर दिले जाते.'],
    ['I walk with faith, purpose and grace.', 'मी श्रद्धा, उद्देश आणि कृपेने चालतो.'],
    ['Divine blessings flow into my life every day.', 'दररोज दैवी आशीर्वाद माझ्या आयुष्यात वाहतात.'],
    ['I am in harmony with the rhythm of the universe.', 'मी विश्वाच्या लयीशी सुसंवादात आहे.'],
    ['Sacred energy fills my home and my heart.', 'पवित्र ऊर्जा माझे घर आणि माझे हृदय भरून टाकते.']] },
  { k: 'sub-10', t: 'Merkabah Protection', mr: 'मर्काबा संरक्षण', icon: '✡', l: [
    ['A field of radiant light spins around me and keeps me safe.', 'तेजस्वी प्रकाशाचे वलय माझ्याभोवती फिरते आणि मला सुरक्षित ठेवते.'],
    ['My energy body is strong, whole and balanced.', 'माझे ऊर्जा-शरीर बळकट, पूर्ण आणि संतुलित आहे.'],
    ['I rise above fear into peace.', 'मी भीतीच्या वर उठून शांतीत प्रवेश करतो.'],
    ['Heaven and earth meet in balance within me.', 'आकाश आणि पृथ्वी माझ्यात संतुलनाने भेटतात.'],
    ['I am centred, grounded and protected.', 'मी केंद्रित, स्थिर आणि संरक्षित आहे.'],
    ['Only loving energy enters my field.', 'फक्त प्रेमळ ऊर्जाच माझ्या क्षेत्रात प्रवेश करते.'],
    ['My light shield grows brighter with every breath.', 'प्रत्येक श्वासाबरोबर माझे प्रकाश-कवच अधिक तेजस्वी होते.'],
    ['I move through the world with calm confidence.', 'मी शांत आत्मविश्वासाने जगात वावरतो.'],
    ['My spirit and body work together in harmony.', 'माझा आत्मा आणि शरीर सुसंवादाने एकत्र काम करतात.'],
    ['I am held in divine light, now and always.', 'मी आत्ता आणि सदैव दैवी प्रकाशात धरलेला आहे.']] },
  { k: 'sub-11', t: 'Womb Healing', mr: 'गर्भाशय उपचार', icon: '🌸', l: [
    ['My womb space is healed, honoured and at peace.', 'माझ्या गर्भाशयाची जागा बरी झाली आहे, सन्मानित आहे आणि शांत आहे.'],
    ['I release pain held by my body and my ancestors.', 'माझ्या शरीराने आणि पूर्वजांनी धरलेली वेदना मी सोडून देतो.'],
    ['My body is wise, sacred and beautiful.', 'माझे शरीर शहाणे, पवित्र आणि सुंदर आहे.'],
    ['I treat my body with gentleness and love.', 'मी माझ्या शरीराशी कोमलतेने आणि प्रेमाने वागतो.'],
    ['My cycles flow with ease and balance.', 'माझी चक्रे सहज आणि संतुलितपणे चालतात.'],
    ['My creative energy is free and alive.', 'माझी सृजनशील ऊर्जा मुक्त आणि जिवंत आहे.'],
    ['I feel safe in my body.', 'मला माझ्या शरीरात सुरक्षित वाटते.'],
    ['I forgive and release every old wound.', 'मी प्रत्येक जुनी जखम क्षमा करून सोडून देतो.'],
    ['Divine feminine energy flows through me.', 'दैवी स्त्रीतत्त्वाची ऊर्जा माझ्यातून वाहते.'],
    ['I am whole, nurtured and deeply loved.', 'मी पूर्ण आहे, जपलेली आहे आणि खोलवर प्रिय आहे.']] },
  { k: 'sub-12', t: 'Violet Flame Protection', mr: 'जांभळी ज्योत संरक्षण', icon: '🔥', l: [
    ['The violet flame surrounds me and keeps me safe.', 'जांभळी ज्योत मला वेढते आणि सुरक्षित ठेवते.'],
    ['The violet flame changes every heavy energy into light.', 'जांभळी ज्योत प्रत्येक जड ऊर्जेचे प्रकाशात रूपांतर करते.'],
    ['I am cleansed by the violet flame of forgiveness.', 'क्षमेच्या जांभळ्या ज्योतीने मी शुद्ध होतो.'],
    ['Old mistakes are released and transformed.', 'जुन्या चुका सोडल्या जातात आणि त्यांचे रूपांतर होते.'],
    ['My home is filled with violet light.', 'माझे घर जांभळ्या प्रकाशाने भरलेले आहे.'],
    ['My family is wrapped in the violet flame.', 'माझे कुटुंब जांभळ्या ज्योतीत गुंडाळलेले आहे.'],
    ['I send violet light to every place that needs healing.', 'जिथे उपचारांची गरज आहे तिथे मी जांभळा प्रकाश पाठवतो.'],
    ['I am free, light and pure.', 'मी मुक्त, हलका आणि शुद्ध आहे.'],
    ['Only love remains within me.', 'माझ्यात फक्त प्रेमच उरते.'],
    ['I am protected by divine love, always.', 'मी सदैव दैवी प्रेमाने संरक्षित आहे.']] },
  { k: 'sub-13', t: 'Sacred Intimacy', mr: 'पवित्र जवळीक', icon: '🌹', l: [
    ['I welcome deep, safe and loving closeness.', 'मी खोल, सुरक्षित आणि प्रेमळ जवळिकीचे स्वागत करतो.'],
    ['I share my true self with an open heart.', 'मी माझे खरे रूप मोकळ्या मनाने व्यक्त करतो.'],
    ['Intimacy in my life is built on trust and respect.', 'माझ्या आयुष्यातील जवळीक विश्वास आणि आदरावर उभी आहे.'],
    ['I feel safe to be seen and loved.', 'दिसणे आणि प्रेम मिळणे मला सुरक्षित वाटते.'],
    ['Tenderness and joy flow between us.', 'कोमलता आणि आनंद आमच्यात वाहतात.'],
    ['I honour my body and my partner\'s body as sacred.', 'मी माझे आणि माझ्या जोडीदाराचे शरीर पवित्र मानून त्याचा सन्मान करतो.'],
    ['We communicate honestly and lovingly.', 'आम्ही प्रामाणिकपणे आणि प्रेमाने संवाद साधतो.'],
    ['Our closeness grows deeper with time.', 'काळाबरोबर आमची जवळीक अधिक खोल होते.'],
    ['Love and devotion guide our union.', 'प्रेम आणि समर्पण आमच्या मिलनाला मार्ग दाखवतात.'],
    ['I am worthy of sacred, joyful love.', 'मी पवित्र, आनंदी प्रेमास पात्र आहे.']] },
  { k: 'sub-14', t: 'Protecting Energy Leaks, Raising Union Frequency & Secret Codes', mr: 'ऊर्जा गळती रोखणे व मिलन स्पंदन वाढवणे', icon: '🔒', l: [
    ['My energy stays with me, strong and full.', 'माझी ऊर्जा माझ्याजवळ राहते, बळकट आणि पूर्ण.'],
    ['I give my attention only to what matters.', 'जे महत्त्वाचे आहे त्यालाच मी माझे लक्ष देतो.'],
    ['I set loving boundaries with ease.', 'मी सहजपणे प्रेमळ मर्यादा ठरवतो.'],
    ['I no longer give my power away.', 'मी आता माझी शक्ती दुसऱ्याला देत नाही.'],
    ['My thoughts, words and actions are aligned.', 'माझे विचार, शब्द आणि कृती एकरूप आहेत.'],
    ['My union grows in love, trust and harmony.', 'माझे मिलन प्रेम, विश्वास आणि सुसंवादात वाढते.'],
    ['Together we rise to a higher, happier vibration.', 'आम्ही एकत्र उच्च, आनंदी स्पंदनाकडे उठतो.'],
    ['I rest deeply and wake up recharged.', 'मी गाढ विश्रांती घेतो आणि नवचैतन्याने जागा होतो.'],
    ['Hidden blessings open up for me now.', 'लपलेले आशीर्वाद आता माझ्यासाठी उघडतात.'],
    ['I am whole, sealed in light and at peace.', 'मी पूर्ण आहे, प्रकाशात सुरक्षित आहे आणि शांत आहे.']] },
  { k: 'sub-15', t: 'Ultimate Wish Fulfilment & Protection from Mind Manipulation', mr: 'इच्छापूर्ती व मनावरील प्रभावापासून संरक्षण', icon: '🌠', l: [
    ['My heartfelt wishes come true in the best way, at the right time.', 'माझ्या मनापासूनच्या इच्छा योग्य वेळी, सर्वोत्तम प्रकारे पूर्ण होतात.'],
    ['I am clear about what I truly want.', 'मला खरोखर काय हवे आहे याबद्दल मी स्पष्ट आहे.'],
    ['I take inspired action, and the universe supports me.', 'मी प्रेरित कृती करतो, आणि विश्व मला साथ देते.'],
    ['My mind belongs to me; I think for myself.', 'माझे मन माझे आहे; मी स्वतः विचार करतो.'],
    ['I see through pressure and stay true to myself.', 'दबाव मला ओळखता येतो आणि मी स्वतःशी प्रामाणिक राहतो.'],
    ['No one can control my thoughts or feelings.', 'माझे विचार किंवा भावना कोणीही नियंत्रित करू शकत नाही.'],
    ['I make my choices calmly and wisely.', 'मी माझे निर्णय शांतपणे आणि शहाणपणाने घेतो.'],
    ['I am grateful for every wish already fulfilled.', 'आधीच पूर्ण झालेल्या प्रत्येक इच्छेसाठी मी कृतज्ञ आहे.'],
    ['Good things come to me easily and often.', 'चांगल्या गोष्टी मला सहज आणि वारंवार मिळतात.'],
    ['I am free, clear-minded and blessed.', 'मी मुक्त, स्पष्ट विचारांचा आणि आशीर्वादित आहे.']] },
  { k: 'sub-16', t: 'Complete Protection', mr: 'संपूर्ण संरक्षण', icon: '🛡', l: [
    ['I am fully protected in body, mind and spirit.', 'मी शरीराने, मनाने आणि आत्म्याने पूर्णपणे संरक्षित आहे.'],
    ['My health is guarded and strong.', 'माझे आरोग्य सुरक्षित आणि बळकट आहे.'],
    ['My home, my work and my money are protected.', 'माझे घर, माझे काम आणि माझा पैसा संरक्षित आहेत.'],
    ['My loved ones are safe wherever they are.', 'माझी प्रिय माणसे जिथे असतील तिथे सुरक्षित आहेत.'],
    ['I make safe, wise choices every day.', 'मी दररोज सुरक्षित, शहाणे निर्णय घेतो.'],
    ['Divine light shields me from all harm.', 'दैवी प्रकाश मला सर्व हानीपासून वाचवतो.'],
    ['I sleep peacefully, guarded through the night.', 'मी रात्रभर संरक्षित राहून शांत झोपतो.'],
    ['I am strong, steady and unafraid.', 'मी बळकट, स्थिर आणि निर्भय आहे.'],
    ['Everything I need comes to me safely.', 'मला हवे ते सर्व सुरक्षितपणे माझ्यापर्यंत येते.'],
    ['I am held in God\'s hands, always.', 'मी सदैव ईश्वराच्या हातात आहे.']] },
  { k: 'sub-17', t: 'Mastery of Neutralized Energies, Heal Blockages, Sexual Traumas, Inner Child Traumas', mr: 'अडथळे दूर करणे व जुन्या जखमांचे उपचार', icon: '🕊', l: [
    ['I am safe now. The past is over.', 'मी आता सुरक्षित आहे. भूतकाळ संपला आहे.'],
    ['Every blockage in my body and mind gently dissolves.', 'माझ्या शरीरातील आणि मनातील प्रत्येक अडथळा हळुवारपणे विरघळतो.'],
    ['I hold my inner child with love and patience.', 'मी माझ्या आतल्या बालकाला प्रेमाने आणि धीराने जवळ घेतो.'],
    ['What happened was not my fault.', 'जे घडले तो माझा दोष नव्हता.'],
    ['My body is mine, and it is sacred.', 'माझे शरीर माझे आहे, आणि ते पवित्र आहे.'],
    ['I heal at my own pace, with kindness.', 'मी माझ्या गतीने, दयाळूपणे बरा होतो.'],
    ['I reclaim my joy, my trust and my freedom.', 'मी माझा आनंद, माझा विश्वास आणि माझे स्वातंत्र्य परत मिळवतो.'],
    ['I let healing energy flow where it is needed.', 'जिथे गरज आहे तिथे मी उपचारांची ऊर्जा वाहू देतो.'],
    ['I am stronger and wiser than what hurt me.', 'ज्याने मला दुखावले त्यापेक्षा मी अधिक बळकट आणि शहाणा आहे.'],
    ['I am whole, worthy and deeply loved.', 'मी पूर्ण आहे, पात्र आहे आणि खोलवर प्रिय आहे.']] },
  { k: 'sub-18', t: 'Cleanse, Pluck & Timeline Collapse', mr: 'शुद्धी, बंध तोडणे व नवी दिशा', icon: '✂', l: [
    ['I cut every cord that drains my energy, with love.', 'माझी ऊर्जा खेचणारा प्रत्येक बंध मी प्रेमाने तोडतो.'],
    ['I release attachments that keep me stuck.', 'मला अडकवून ठेवणाऱ्या आसक्ती मी सोडून देतो.'],
    ['I choose my best path, and I step onto it now.', 'मी माझा सर्वोत्तम मार्ग निवडतो, आणि आता त्यावर पाऊल ठेवतो.'],
    ['Old possibilities that are not for my good fall away.', 'माझ्या हिताच्या नसलेल्या जुन्या शक्यता गळून पडतात.'],
    ['My future is bright, and it begins today.', 'माझे भविष्य उज्ज्वल आहे, आणि त्याची सुरुवात आजपासून होते.'],
    ['I am cleansed of every energy that is not mine.', 'जी ऊर्जा माझी नाही त्या सर्वांपासून मी शुद्ध होतो.'],
    ['Change comes to me quickly and gently.', 'बदल माझ्याकडे वेगाने आणि हळुवारपणे येतो.'],
    ['I trust the shift that is happening in my life.', 'माझ्या आयुष्यात घडणाऱ्या बदलावर माझा विश्वास आहे.'],
    ['I live my highest and happiest path.', 'मी माझा सर्वोच्च आणि सर्वात आनंदी मार्ग जगतो.'],
    ['I am free and moving forward.', 'मी मुक्त आहे आणि पुढे जात आहे.']] },
  { k: 'sub-19', t: '8/8 Portal Highest Timeline Activation, Abundance & Nighttime Protection', mr: '८/८ द्वार: सर्वोच्च मार्ग, समृद्धी व रात्रीचे संरक्षण', icon: '🌙', l: [
    ['I step into my highest path now.', 'मी आता माझ्या सर्वोच्च मार्गावर पाऊल ठेवतो.'],
    ['Abundance flows to me from many directions.', 'समृद्धी अनेक दिशांनी माझ्याकडे वाहते.'],
    ['Money comes to me easily and stays with me.', 'पैसा माझ्याकडे सहज येतो आणि माझ्याजवळ राहतो.'],
    ['I am grateful for all the wealth in my life.', 'माझ्या आयुष्यातील सर्व संपत्तीसाठी मी कृतज्ञ आहे.'],
    ['Every opportunity I need opens for me.', 'मला हवी असलेली प्रत्येक संधी माझ्यासाठी उघडते.'],
    ['I sleep deeply and safely through the night.', 'मी रात्रभर गाढ आणि सुरक्षित झोपतो.'],
    ['While I sleep, I am protected and renewed.', 'मी झोपेत असताना संरक्षित राहतो आणि नवीन होतो.'],
    ['My dreams are peaceful and full of guidance.', 'माझी स्वप्ने शांत आणि मार्गदर्शनाने भरलेली असतात.'],
    ['I wake up blessed, rested and ready.', 'मी आशीर्वादित, विश्रांत आणि तयार होऊन जागा होतो.'],
    ['My life grows richer in every way.', 'माझे जीवन प्रत्येक प्रकारे अधिक समृद्ध होते.']] },
  { k: 'sub-20', t: 'Sophia Frequency', mr: 'सोफिया (दैवी प्रज्ञा) स्पंदन', icon: '🦋', l: [
    ['Divine wisdom lives within me.', 'दैवी प्रज्ञा माझ्यात वास करते.'],
    ['I trust my inner knowing.', 'माझ्या आतल्या जाणिवेवर माझा विश्वास आहे.'],
    ['I speak with wisdom, kindness and truth.', 'मी प्रज्ञा, दयाळूपणा आणि सत्याने बोलतो.'],
    ['My heart and mind are in harmony.', 'माझे हृदय आणि मन सुसंवादात आहेत.'],
    ['I see clearly what is true.', 'जे सत्य आहे ते मला स्पष्ट दिसते.'],
    ['Compassion guides every choice I make.', 'माझ्या प्रत्येक निर्णयाला करुणा मार्ग दाखवते.'],
    ['I honour the sacred feminine wisdom in all beings.', 'सर्व जीवांतील पवित्र स्त्रीतत्त्वाच्या प्रज्ञेचा मी सन्मान करतो.'],
    ['I grow wiser and gentler every day.', 'मी दररोज अधिक शहाणा आणि कोमल होतो.'],
    ['Creativity and insight flow through me.', 'सृजनशीलता आणि अंतर्दृष्टी माझ्यातून वाहतात.'],
    ['I am a calm, loving light of wisdom.', 'मी प्रज्ञेचा शांत, प्रेमळ प्रकाश आहे.']] },
  { k: 'sub-21', t: 'Fully Awakened Divine Masculine', mr: 'पूर्ण जागृत दैवी पुरुषतत्त्व', icon: '☀️', l: [
    ['My divine masculine is fully awake and healthy.', 'माझे दैवी पुरुषतत्त्व पूर्णपणे जागृत आणि निरोगी आहे.'],
    ['I act with courage, focus and integrity.', 'मी धैर्य, एकाग्रता आणि प्रामाणिकपणाने कृती करतो.'],
    ['I protect and provide with love, not fear.', 'मी भीतीने नव्हे, तर प्रेमाने संरक्षण आणि पालनपोषण करतो.'],
    ['I keep my word and follow through.', 'मी माझा शब्द पाळतो आणि काम पूर्ण करतो.'],
    ['I feel my emotions and stay steady.', 'मी माझ्या भावना अनुभवतो आणि स्थिर राहतो.'],
    ['I lead with a clear mind and an open heart.', 'मी स्पष्ट मनाने आणि मोकळ्या हृदयाने नेतृत्व करतो.'],
    ['I honour and respect the feminine.', 'मी स्त्रीतत्त्वाचा सन्मान आणि आदर करतो.'],
    ['I am present, patient and dependable.', 'मी उपस्थित, धीराचा आणि विश्वासार्ह आहे.'],
    ['My strength is gentle and my gentleness is strong.', 'माझे सामर्थ्य कोमल आहे आणि माझी कोमलता सामर्थ्यवान आहे.'],
    ['I stand in my purpose with confidence.', 'मी आत्मविश्वासाने माझ्या ध्येयात उभा आहे.']] },
  { k: 'sub-22', t: 'Release Push Pull Dynamics', mr: 'ओढाताण सोडून देणे', icon: '🌊', l: [
    ['I release the need to chase or to run.', 'पाठलाग करण्याची किंवा पळून जाण्याची गरज मी सोडून देतो.'],
    ['I stay calm and centred in love.', 'मी प्रेमात शांत आणि केंद्रित राहतो.'],
    ['I let love flow without pressure or fear.', 'मी प्रेम दबाव किंवा भीतीशिवाय वाहू देतो.'],
    ['I feel secure in myself, whatever others do.', 'इतर काहीही करोत, मला स्वतःमध्ये सुरक्षित वाटते.'],
    ['I respect the free will of others, and my own.', 'मी इतरांच्या आणि माझ्याही इच्छास्वातंत्र्याचा आदर करतो.'],
    ['Closeness feels safe to me now.', 'जवळीक आता मला सुरक्षित वाटते.'],
    ['I respond with patience instead of reacting.', 'मी प्रतिक्रिया देण्याऐवजी धीराने प्रतिसाद देतो.'],
    ['My relationship moves with ease and steadiness.', 'माझे नाते सहज आणि स्थिरपणे पुढे जाते.'],
    ['I trust divine timing completely.', 'ईश्वरी वेळेवर माझा पूर्ण विश्वास आहे.'],
    ['I am at peace, and peace surrounds my heart.', 'मी शांत आहे, आणि शांती माझ्या हृदयाला वेढते.']] },
  { k: 'sub-23', t: 'Magical Permanent Harmonious Reunion', mr: 'सुसंवादी, कायमचे पुनर्मिलन', icon: '💫', l: [
    ['I welcome harmonious reunion in divine timing.', 'ईश्वरी वेळेत होणाऱ्या सुसंवादी पुनर्मिलनाचे मी स्वागत करतो.'],
    ['My heart is healed and ready for lasting love.', 'माझे हृदय बरे झाले आहे आणि टिकाऊ प्रेमासाठी तयार आहे.'],
    ['Love that is meant for me always finds its way.', 'माझ्यासाठी असलेले प्रेम नेहमी आपला मार्ग शोधते.'],
    ['I forgive the past and open to a new beginning.', 'मी भूतकाळाला क्षमा करतो आणि नव्या सुरुवातीसाठी उघडतो.'],
    ['Our reunion is peaceful, joyful and lasting.', 'आमचे पुनर्मिलन शांत, आनंदी आणि टिकाऊ आहे.'],
    ['We meet again as wiser, kinder people.', 'आम्ही अधिक शहाणे, अधिक दयाळू होऊन पुन्हा भेटतो.'],
    ['Respect and understanding grow between us.', 'आमच्यात आदर आणि समजूतदारपणा वाढतो.'],
    ['I trust that what is right for both of us will happen.', 'आम्हा दोघांसाठी जे योग्य आहे तेच घडेल यावर माझा विश्वास आहे.'],
    ['I am happy and whole, today and always.', 'मी आज आणि सदैव आनंदी आणि पूर्ण आहे.'],
    ['Our home is filled with harmony and love.', 'आमचे घर सुसंवाद आणि प्रेमाने भरलेले आहे.']] },
];
const affSetGroupKey = s => 'g' + s.k;   // the group a set becomes when added
const affSetAdded = (a, s) => !!a?.groups?.some(g => g.k === affSetGroupKey(s));
function affAddSet(a, s){
  if (affSetAdded(a, s)) return false;
  const i = AFF_SETS.indexOf(s), [c1, c2] = AFF_G_COLS[i % AFF_G_COLS.length];
  (a.groups ||= []).push({ k: affSetGroupKey(s), name: s.t, icon: s.icon, c1, c2, set: s.k });
  s.l.forEach(([text, mr], j) => a.items.push({ id: `x${s.k.slice(4)}_${j}`, area: affSetGroupKey(s), kind: 'done', text, mr, on: true, fav: false, set: s.k }));
  return true;
}
/* the library on the Affirmations tab: each set folds open to show English and Marathi in two sections */
function affSetsHTML(a){
  const n = AFF_SETS.filter(s => affSetAdded(a, s)).length;
  return `<details class="card affsets" ${S.affSetsOpen ? 'open' : ''} data-affsets><summary><b>🎧 Sets for the subliminals</b><span class="mute"> · ${AFF_SETS.length} sets, English and मराठी${n ? ` · ${n} added` : ''}</span></summary>
    <p class="mute cxsmall">One set for each subliminal in the catalog, written for this app on that title's theme. They are not the hidden words in those recordings (those aren't published). Add a set as a group, then make your own subliminal from it.</p>
    <ul class="affsetlist">${AFF_SETS.map(s => { const added = affSetAdded(a, s), open = S.affSetOpen === s.k;
      return `<li><details ${open ? 'open' : ''} data-affset="${s.k}"><summary><span aria-hidden="true">${s.icon}</span> <b>${esc(s.t)}</b><span class="mute" lang="mr"> · ${esc(s.mr)}</span>${added ? ' <span class="affsetok">✓ added</span>' : ''}</summary>
        <div class="affsetcols"><section><h4>English</h4><ol>${s.l.map(x => `<li>${esc(x[0])}</li>`).join('')}</ol></section>
          <section lang="mr"><h4>मराठी</h4><ol>${s.l.map(x => `<li>${esc(x[1])}</li>`).join('')}</ol></section></div>
        <div class="row affsetbtns">${added ? `<button class="btn sm" data-act="affsetgo" data-k="${s.k}">Open the group</button>` : `<button class="btn sm pri" data-act="affsetadd" data-k="${s.k}">＋ Add as a group</button>`}
          <button class="btn sm" data-act="affsetsb" data-k="${s.k}">🎧 Make a subliminal from it</button></div>
        <div class="row affsetplay" role="group" aria-label="Play this set, read aloud"><span class="mute">▶ Play aloud · ${pxFmt(s.l.length * Math.max(1, Number(affO('reps')) || 1) * 7)}</span>${[['en', 'English'], ['mr', 'मराठी'], ['both', 'Both']].map(([l, n]) => `<button class="btn sm${l === 'en' ? ' pri' : ''}" data-act="affsetplay" data-k="${s.k}" data-l="${l}"${l === 'mr' ? ' lang="mr"' : ''}>${n}</button>`).join('')}</div></details></li>`; }).join('')}</ul></details>`;
}
async function affSetEnsure(k){ const a = S.aff, s = AFF_SETS.find(x => x.k === k); if (!a || !s) return null; if (affAddSet(a, s)) await affSave(a); return s; }
onAct({
  affsetadd: async b => { try { const s = await affSetEnsure(b.dataset.k); if (s) toast(`Added "${s.t}" as a group`); } catch (e){ toast('Not saved: ' + e.message); } fillAff(); },
  /* read the set aloud, moving on by itself, in the language picked (the Affirmations language switch follows it) */
  affsetplay: async b => { let s; try { s = await affSetEnsure(b.dataset.k); } catch (e){ return toast('Not saved: ' + e.message); } if (!s) return;
    affSetOpt('lang', b.dataset.l); fillAff(); affStart('area:' + affSetGroupKey(s), { auto: true, voice: true }); },
  affsetgo: async b => { const s = AFF_SETS.find(x => x.k === b.dataset.k); if (!s) return; S.affArea = affSetGroupKey(s); S.affEdit = true; fillAff(); document.querySelector('.affedit')?.scrollIntoView({ block: 'start' }); },
  affsetsb: async b => { let s; try { s = await affSetEnsure(b.dataset.k); } catch (e){ return toast('Not saved: ' + e.message); } if (!s) return;
    sbSave({ src: 'grp:' + affSetGroupKey(s), off: {}, name: s.t }, false); store.set(prefKey('pxtab'), 'sub');
    if (navStyle() === 'classic'){ S.tab = 'breathe'; S.psub = 'sub'; } else setView('breathe:sub'); render(); scrollTo(0, 0); toast(`Subliminal maker: words from "${s.t}"`); },
});
document.addEventListener('toggle', e => { const t = e.target; if (t?.matches?.('[data-affsets]')) S.affSetsOpen = t.open; else if (t?.matches?.('[data-affset]')){ if (t.open) S.affSetOpen = t.dataset.affset; else if (S.affSetOpen === t.dataset.affset) S.affSetOpen = null; } }, true);
