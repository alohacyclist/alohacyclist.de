/* Everything the start page says, in both languages. The markup lives in components/Home.astro,
   the words the rider's scripts write live in i18n/ride.js. */
export const PAGE = {
  de: {
    title: 'Christian Müller · alohacyclist',
    description: 'Christian Müller, Fullstack-Entwickler in Köln. Projekte rund um Sport, Messung und Software.',
    stage: {
      label: '3D-Radfahrer mit Messwerten',
      canvas: 'Radfahrer als 3D-Drahtmodell. Ziehen oder Pfeiltasten links und rechts drehen die Ansicht. Enter tritt an.',
      knee: 'Knie rechts', wind: 'Wind', gap: 'Abstand', gust: 'Gegenwind',
      drag: 'Ziehen dreht', click: 'Klick', tap: 'Tippen', kick: 'auf den Fahrer tritt an',
      back: 'Zurück zur Etappe', pause: 'Pause', loading: '3D-Ansicht lädt …',
    },
    panel: {
      title: 'Fahrer einstellen', close: 'Schließen', groups: 'Reglergruppen',
      tabs: { fahrer: 'Fahrer', strecke: 'Strecke', wind: 'Wind und Gruppe' },
      pw: 'Leistung', wkgIn: 'relativ', mass: 'Gewicht', cad: 'Kadenz', pos: 'Position', saddle: 'Sattel',
      seg: 'Strecke', grade: 'Steigung', surf: 'Boden', bar: 'Druck',
      wind: 'Wind', windDir: 'Richtung', grp: 'Gruppe', place: 'Platz', gap: 'Abstand',
      rebuild: 'Neu aufbauen', reset: 'Ansicht zurücksetzen', sources: 'Quellen zu dieser Einstellung', model: 'Modell und Quellen',
    },
    hud: {
      speed: 'Tempo', power: 'Leistung', powerTitle: 'Seitlich ziehen ändert die Leistung', energy: 'Energie',
      work: 'kJ/h Arbeit', yours: 'Deine Zeit', kom: 'Strava-KOM',
    },
    who: 'Fullstack-Entwickler',
    lede: 'Ich baue Produkte von der ersten Idee über das Datenbankmodell bis zur fertigen Oberfläche. Zurzeit bei TireTask in Köln: Android-App, Web-Portal und Cloud-Backend mit React, TypeScript und Google Cloud. Davor war ich Grundschullehrer und erkläre Technik deshalb so, dass sie auch ohne technischen Hintergrund verständlich ist.',
    links: { contact: 'Kontakt', experience: 'Erfahrung', projects: 'Projekte' },
    aside: 'Der Fahrer rechnet wirklich: Tempo, W/kg, Energieverbrauch und Fahrzeit aus Leistung, Gewicht, Wind, Untergrund und Windschatten. Über das Regler-Symbol im Bild schickst du ihn die Alpe d’Huez hoch oder hinter ein Motorrad.',
    about: {
      heading: 'Über mich', way: 'Der Weg hierher',
      text: [
        'Ich habe Sport an der Deutschen Sporthochschule Köln studiert und war sechs Jahre lang Grundschullehrer. Während der Corona-Pandemie habe ich gemerkt, wie viel Freude mir das Programmieren und das Lösen von Problemen macht, und bin 2021 in die Entwicklung gewechselt.',
        'Seitdem: ein Bootcamp bei Ironhack, berufsbegleitend der B.Sc. in Wirtschaftsinformatik an der FOM und Stellen bei Compay und TireTask. Heute verantworte ich Features von der ersten Skizze bis zum Deployment. Ich arbeite täglich mit Coding-Agenten und verantworte den Code trotzdem selbst: zu jedem Bugfix ein Regressionstest, vor jedem Pull Request ein Review.',
        'Ich bin passionierter Radfahrer, am liebsten auf langen Strecken wie dem Race Around the Netherlands 2024 oder der Transpyrenees 2023, und liebe einen guten Kaffee aus dem Siebträger.',
      ],
    },
    exp: {
      heading: 'Erfahrung', stack: 'Stack', education: 'Ausbildung', skills: 'Kenntnisse',
      /* jobs since the switch into development, newest first; did = what I built there */
      jobs: [
        {
          name: 'TireTask',
          role: 'Full Stack Software Engineer',
          when: 'Köln · seit 09/2025',
          text: 'B2B-SaaS für den Reifenservice: Android-App für Monteure, Web-Portal und Cloud-Backend. Team aus drei Entwicklern.',
          did: [
            'LKW-Lösung in vier Monaten neu gestaltet und umgesetzt: rund 40 Screens, vom Konzept bis zum Deployment.',
            'Reifenerkennung per Foto zur Produktionsreife gebracht. OCR-Anbieter und Abgleich-Logik mit einem eigenen Test-Werkzeug per Messreihe an 95 Testreifen ausgewählt.',
            'Schnittstellen zu Reifenherstellern und Warenwirtschaftssystemen gebaut, Vormontage-Aufträge kommen alle 15 Minuten automatisch an.',
            'Nutzungsbericht je Kundenfirma allein gebaut, von der Aggregation in BigQuery bis zu KPI-Kacheln und 26-Wochen-Charts. Dazu eine Live-Auftragsübersicht für Filialen mit einer Kachel je Monteur.',
            'Releases auf Expo/EAS mit Over-the-Air-Updates und einem Testkanal pro Pull Request umgestellt, 45 der 58 automatisierten Gerätetests der App geschrieben.',
          ],
          stack: 'React, React Native, TypeScript, Expo, Firebase/Firestore, Cloud Functions, BigQuery, GitHub Actions',
        },
        {
          name: 'TONCash',
          role: 'Freelance Full Stack Engineer',
          when: 'remote, nebenberuflich · 11/2024 – 07/2025',
          text: 'MVP einer Krypto-Cashback-App als Telegram Mini App in der Frühphase mitentwickelt, direkt mit einem Mitgründer. Kurz danach folgte die Investition von TON Ventures.',
          did: ['Datenbankarchitektur konzipiert, Features in App und CMS umgesetzt.'],
          stack: 'TypeScript, React, Firebase, Tailwind CSS',
        },
        {
          name: 'Compay',
          role: 'Full Stack Software Engineer',
          when: 'Erkrath · 10/2022 – 07/2025',
          text: 'Payment- und Billing-Dienstleister für eine internationale Gruppe von Online-Plattformen. Entwicklerteam mit sechs Personen.',
          did: [
            'Internes CRM in Figma mit den Nutzern gestaltet und neu umgesetzt, inklusive Schnittstelle zum Backend.',
            'Finanzinformationssystem für die Geschäftsführung neu gestaltet und visualisiert, danach deutlich stärker genutzt.',
            'OTP-Login für das Kundenportal entwickelt, über das sich alle Endkunden der Gruppe anmelden.',
          ],
          stack: 'Java, PostgreSQL, JavaScript, CSS',
        },
      ],
      schools: [
        { when: '2022 – 2026', name: 'FOM Hochschule', text: 'B.Sc. Wirtschaftsinformatik, berufsbegleitend, Note 1,8' },
        { when: '2021 – 2022', name: 'Ironhack', text: 'Web Development Bootcamp, berufsbegleitend' },
        { when: '2009 – 2013', name: 'Deutsche Sporthochschule Köln', text: 'B.A. Sport und Gesundheit in Prävention und Rehabilitation, mit einem Jahr an der Auckland University of Technology' },
      ],
      skillset: [
        { area: 'Kern', text: 'TypeScript, React, Node.js, PostgreSQL, Google Cloud (Firebase, Cloud Functions, BigQuery)' },
        { area: 'Frontend', text: 'Next.js, React Native, Dashboards und Datenvisualisierung, Echtzeit-UIs, eigene UI-Komponenten, MUI' },
        { area: 'Backend', text: 'Node.js, Firestore, Supabase, Cloudflare Workers, Hono, Java' },
        { area: 'Qualität', text: 'Vitest, Jest, Playwright, GitHub Actions, EAS/OTA-Updates, Sentry' },
      ],
    },
    projects: {
      heading: 'Projekte', more: 'Weitere Projekte', stack: 'Stack',
      pick: 'Wähle eine Einheit, der Fahrer fährt sie:',
      tip: 'Dein Tipp für die Alpe d’Huez', submit: 'Tipp abgeben',
      rampio: {
        name: 'Rampio', state: 'in der Testphase', title: 'Laktatdiagnostik im Browser',
        text: 'Software für Laktattests: Stufentests erfassen, Schwellen nach verschiedenen Modellen vergleichen, Trainingszonen ableiten und Berichte für Athletinnen und Athleten erzeugen. Für Coaches, Labore und alle, die sich selbst testen.',
        stack: 'Next.js, Supabase/Postgres mit Row-Level-Security, Playwright',
        alt: 'Startseite von rampio.de',
      },
      etmal: {
        name: 'Etmal', state: 'Beta', title: 'Wahl statt Plan',
        text: 'Eine Trainingsapp für Laufen, Schwimmen und Radfahren auf Basis von intervals.icu. Man definiert sportliche Ziele und individuelles Zeitbudget und die App erledigt den Rest. Damit konnte ich mit rund 20 Laufkilometern pro Woche über einen Zeitraum von drei Monaten eine 10-km-Zeit von 36:49 Minuten erreichen.',
        stack: 'React, Hono, Cloudflare Workers',
        alt: 'Startseite von etmal.coach',
      },
      ridtipp: {
        name: 'Ridtipp', state: 'Saison 2026', title: 'Radsport-Tippspiel',
        text: 'Entstanden aus einer WhatsApp-Gruppe (dem Radsport Informations Dienst, kurz RID), um unsere abgegebenen Tipps für Grand Tours und Monumente über die Radsportsaison zu organisieren und abzubilden.',
        stack: 'React, TypeScript, Supabase, pgTAP',
        alt: 'Etappen der Tour de France 2026 auf ridtipp.xyz am Handy',
      },
      bikefit: {
        name: 'Bachelorarbeit', state: 'BikeFit', title: 'Pose Estimation im Browser',
        text: 'Wie genau und wie schnell misst ein quantisiertes MoveNet-Lightning-Modell den Kniewinkel beim Radfahren, direkt im Browser? Gemessen gegen eine Ground Truth aus Tracker. FP16 hielt die Genauigkeit von FP32, INT8 war im WASM-Backend langsamer.',
        stack: 'TensorFlow.js, WebAssembly, MoveNet, Python',
        alt: 'BikeFit misst den Kniewinkel in einem Trainingsvideo',
      },
      alltagsinstallation: {
        name: 'Alltagsinstallation', state: 'live', title: 'Ein Museum, in dem die KI nur vorschlagen darf',
        text: 'Ein digitales Museum für Kunst im Alltag. Inspiriert durch <a href="https://www.instagram.com/paulusgoerden/" rel="noopener">Paulus Goerden</a>. Die gezeigten Alltagsinstallationen können selbst oder aus verschiedenen Rollen heraus von KI interpretiert und beschrieben werden.',
        stack: 'React, Supabase, Edge Functions, OpenAI',
        alt: 'Rundgang auf alltagsinstallation.de am Handy',
      },
    },
    contact: { heading: 'Kontakt', ask: 'Du willst über ein Produkt oder eine Zusammenarbeit sprechen? Schreib mir.', place: 'Köln', bye: 'Danke fürs Mitfahren.' },
    route: 'Strecke',
  },

  en: {
    title: 'Christian Müller · alohacyclist',
    description: 'Christian Müller, full stack software engineer in Cologne. Projects around sport, measurement and software.',
    stage: {
      label: '3D cyclist with readouts',
      canvas: 'Cyclist as a 3D wireframe. Drag, or use the left and right arrow keys, to turn the view. Enter starts a sprint.',
      knee: 'Right knee', wind: 'Wind', gap: 'Gap', gust: 'Headwind',
      drag: 'Drag to turn', click: 'click', tap: 'tap', kick: 'the rider to sprint',
      back: 'Back to the stage', pause: 'Pause', loading: 'Loading 3D view …',
    },
    panel: {
      title: 'Set up the rider', close: 'Close', groups: 'Control groups',
      tabs: { fahrer: 'Rider', strecke: 'Route', wind: 'Wind and group' },
      pw: 'Power', wkgIn: 'relative', mass: 'Weight', cad: 'Cadence', pos: 'Position', saddle: 'Saddle',
      seg: 'Route', grade: 'Gradient', surf: 'Surface', bar: 'Pressure',
      wind: 'Wind', windDir: 'Direction', grp: 'Group', place: 'Place', gap: 'Gap',
      rebuild: 'Rebuild', reset: 'Reset view', sources: 'Sources for this setting', model: 'Model and sources',
    },
    hud: {
      speed: 'Speed', power: 'Power', powerTitle: 'Drag sideways to change the power', energy: 'Energy',
      work: 'kJ/h work', yours: 'Your time', kom: 'Strava KOM',
    },
    who: 'Full Stack Software Engineer',
    lede: 'I build products from the first idea through the data model to the finished interface. Currently at TireTask in Cologne: Android app, web portal and cloud backend with React, TypeScript and Google Cloud. Before that I was a primary school teacher, so I explain technology in a way that makes sense without a technical background.',
    links: { contact: 'Contact', experience: 'Experience', projects: 'Projects' },
    aside: 'The rider does the math for real: speed, W/kg, energy use and riding time from power, weight, wind, surface and drafting. Use the slider icon in the picture to send him up Alpe d’Huez or behind a motorcycle.',
    about: {
      heading: 'About me', way: 'The way here',
      text: [
        'I studied sport at the German Sport University Cologne and was a primary school teacher for six years. During the Covid pandemic I noticed how much I enjoy programming and solving problems, and in 2021 I moved into software development.',
        'Since then: a bootcamp at Ironhack, a part-time B.Sc. in Business Informatics at FOM alongside work, and jobs at Compay and TireTask. Today I own features from the first sketch to deployment. I work with coding agents every day and still answer for the code myself: a regression test for every bug fix, a review before every pull request.',
        'I am a passionate cyclist, happiest on long routes such as the Race Around the Netherlands 2024 or the Transpyrenees 2023, and I love a good coffee from the espresso machine.',
      ],
    },
    exp: {
      heading: 'Experience', stack: 'Stack', education: 'Education', skills: 'Skills',
      jobs: [
        {
          name: 'TireTask',
          role: 'Full Stack Software Engineer',
          when: 'Cologne · since 09/2025',
          text: 'B2B SaaS for tire service: Android app for technicians, web portal and cloud backend. Team of three developers.',
          did: [
            'Redesigned and built the truck solution in four months: about 40 screens, from concept to deployment.',
            'Brought tire recognition from photos to production. Chose the OCR provider and the matching logic with a test tool of my own, in a measurement series on 95 test tires.',
            'Built interfaces to tire manufacturers and ERP systems; pre-mounting orders arrive automatically every 15 minutes.',
            'Built the usage report per customer company on my own, from the aggregation in BigQuery to KPI tiles and 26-week charts. Plus a live job overview for branches, with one tile per technician.',
            'Moved releases to Expo/EAS with over-the-air updates and a test channel per pull request, and wrote 45 of the app’s 58 automated device tests.',
          ],
          stack: 'React, React Native, TypeScript, Expo, Firebase/Firestore, Cloud Functions, BigQuery, GitHub Actions',
        },
        {
          name: 'TONCash',
          role: 'Freelance Full Stack Engineer',
          when: 'remote, part-time · 11/2024 – 07/2025',
          text: 'Helped build the MVP of a crypto cashback app as a Telegram Mini App in its early phase, working directly with a co-founder. The investment by TON Ventures followed shortly afterwards.',
          did: ['Designed the database architecture and built features in the app and the CMS.'],
          stack: 'TypeScript, React, Firebase, Tailwind CSS',
        },
        {
          name: 'Compay',
          role: 'Full Stack Software Engineer',
          when: 'Erkrath, Germany · 10/2022 – 07/2025',
          text: 'Payment and billing provider for an international group of online platforms. Development team of six.',
          did: [
            'Designed the internal CRM in Figma together with its users and rebuilt it, including the interface to the backend.',
            'Redesigned and visualized the financial information system for management; it has been used far more since.',
            'Built the OTP login for the customer portal through which all end customers of the group sign in.',
          ],
          stack: 'Java, PostgreSQL, JavaScript, CSS',
        },
      ],
      schools: [
        { when: '2022 – 2026', name: 'FOM University of Applied Sciences', text: 'B.Sc. Business Informatics, part-time alongside work, grade 1.8 (German scale, 1.0 is best)' },
        { when: '2021 – 2022', name: 'Ironhack', text: 'Web Development Bootcamp, part-time' },
        { when: '2009 – 2013', name: 'German Sport University Cologne', text: 'B.A. Sport and Health in Prevention and Rehabilitation, including one year at Auckland University of Technology' },
      ],
      skillset: [
        { area: 'Core', text: 'TypeScript, React, Node.js, PostgreSQL, Google Cloud (Firebase, Cloud Functions, BigQuery)' },
        { area: 'Frontend', text: 'Next.js, React Native, dashboards and data visualization, real-time UIs, custom UI components, MUI' },
        { area: 'Backend', text: 'Node.js, Firestore, Supabase, Cloudflare Workers, Hono, Java' },
        { area: 'Quality', text: 'Vitest, Jest, Playwright, GitHub Actions, EAS/OTA updates, Sentry' },
      ],
    },
    projects: {
      heading: 'Projects', more: 'More projects', stack: 'Stack',
      pick: 'Pick a session and the rider rides it:',
      tip: 'Your guess for Alpe d’Huez', submit: 'Submit guess',
      rampio: {
        name: 'Rampio', state: 'in testing', title: 'Lactate testing in the browser',
        text: 'Software for lactate tests: record step tests, compare thresholds across different models, derive training zones and generate reports for athletes. For coaches, labs and anyone who tests themselves.',
        stack: 'Next.js, Supabase/Postgres with row-level security, Playwright',
        alt: 'Home page of rampio.de',
      },
      etmal: {
        name: 'Etmal', state: 'beta', title: 'A choice, not a plan',
        text: 'A training app for running, swimming and cycling, built on intervals.icu. You set your goals and your time budget, and the app does the rest. With about 20 km of running a week over three months, it got me to a 10 km time of 36:49.',
        stack: 'React, Hono, Cloudflare Workers',
        alt: 'Home page of etmal.coach',
      },
      ridtipp: {
        name: 'Ridtipp', state: 'season 2026', title: 'Cycling prediction game',
        text: 'Grew out of a WhatsApp group (the Radsport Informations Dienst, RID for short) to organize and show our predictions for the Grand Tours and Monuments across the cycling season.',
        stack: 'React, TypeScript, Supabase, pgTAP',
        alt: 'Stages of the Tour de France 2026 on ridtipp.xyz on a phone',
      },
      bikefit: {
        name: 'Bachelor’s thesis', state: 'BikeFit', title: 'Pose estimation in the browser',
        text: 'How accurately and how fast does a quantized MoveNet Lightning model measure the knee angle while cycling, right in the browser? Measured against a ground truth from Tracker. FP16 matched the accuracy of FP32; INT8 was slower in the WASM backend.',
        stack: 'TensorFlow.js, WebAssembly, MoveNet, Python',
        alt: 'BikeFit measuring the knee angle in a training video',
      },
      alltagsinstallation: {
        name: 'Alltagsinstallation', state: 'live', title: 'A museum where the AI may only suggest',
        text: 'A digital museum for art in everyday life. Inspired by <a href="https://www.instagram.com/paulusgoerden/" rel="noopener">Paulus Goerden</a>. Visitors can interpret and describe the everyday installations on show themselves, or let AI do it from different roles.',
        stack: 'React, Supabase, Edge Functions, OpenAI',
        alt: 'Tour of alltagsinstallation.de on a phone',
      },
    },
    contact: { heading: 'Contact', ask: 'Want to talk about a product or about working together? Write to me.', place: 'Cologne', bye: 'Thanks for riding along.' },
    route: 'Route',
  },
};

/* Layout words: navigation, footer, and the link to the other language */
export const SITE = {
  de: {
    nav: 'Hauptnavigation', experience: 'Erfahrung', projects: 'Projekte', contact: 'Kontakt',
    other: { code: 'EN', lang: 'en', href: '/en/', label: 'English version' },
    home: '/', foot: 'alohacyclist.de · Köln', legal: 'Rechtliches', imprint: 'Impressum', privacy: 'Datenschutz',
    locale: 'de_DE', og: '/og.png', ogAlt: 'Christian Müller, Fullstack-Entwickler. Daneben ein Radfahrer als 3D-Drahtmodell.',
  },
  en: {
    nav: 'Main navigation', experience: 'Experience', projects: 'Projects', contact: 'Contact',
    other: { code: 'DE', lang: 'de', href: '/', label: 'Deutsche Fassung' },
    home: '/en/', foot: 'alohacyclist.de · Cologne', legal: 'Legal', imprint: 'Legal notice (German)', privacy: 'Privacy (German)',
    locale: 'en_US', og: '/og-en.png', ogAlt: 'Christian Müller, Full Stack Software Engineer. Next to it a cyclist as a 3D wireframe.',
  },
};
