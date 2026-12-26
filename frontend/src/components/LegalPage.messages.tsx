import { Link } from '@tanstack/react-router'
import { defineMessages } from '#/lib/i18n'
import { SITE } from '#/lib/site'

const mail = <a href={`mailto:${SITE.email}`}>{SITE.email}</a>

/*
 * Drafts written to match how the product actually works today (see server/src).
 * Have them reviewed by a lawyer before launch, and update `updated` in both languages whenever the text changes.
 */
export const legalMessages = defineMessages({
  en: {
    contents: 'On this page',
    lastUpdated: (date: string) => `Last updated ${date}`,
    alsoSee: 'Also see',
    and: ' and ',
    docs: {
  privacy: {
    title: 'Privacy Policy',
    intro: 'What personal information Shigjetademy collects, why we collect it, and the choices you have.',
    updated: '9 October 2026',
    sections: [
      {
        id: 'who-we-are',
        heading: 'Who we are',
        body: (
          <>
            <p>
              Shigjetademy is an education management platform for schools, academies and tutoring centres. This
              policy covers this website and the Shigjetademy dashboard.
            </p>
            <p>
              Schools and academies that use Shigjetademy decide what student, parent and staff information they put in
              it. For that information, the organization is the data controller and Shigjetademy processes it on their
              behalf. For information you give us directly, such as a demo request, Shigjetademy is the controller.
            </p>
          </>
        ),
      },
      {
        id: 'what-we-collect',
        heading: 'Information we collect',
        body: (
          <>
            <p>
              <strong>When you request a demo:</strong> your name, email address, organization name, organization type
              and size.
            </p>
            <p>
              <strong>When you have an account:</strong> your name, email address, organization and a securely hashed
              version of your password. We never store your password in readable form.
            </p>
            <p>
              <strong>Information organizations add to the dashboard:</strong> such as student and family contact
              details, enrolments, timetables, attendance, grades, learning materials, invoices and payment status, and
              messages.
            </p>
            <p>
              <strong>When you sign in:</strong> a session cookie that keeps you signed in. We do not use advertising or
              analytics cookies.
            </p>
          </>
        ),
      },
      {
        id: 'how-we-use',
        heading: 'How we use it',
        body: (
          <ul>
            <li>To reply to demo requests and set up your organization’s account.</li>
            <li>To provide the dashboard and its features to your organization.</li>
            <li>To keep accounts secure, for example by limiting repeated failed sign-ins.</li>
            <li>To contact you about your account and important changes to the service.</li>
          </ul>
        ),
      },
      {
        id: 'sharing',
        heading: 'Who we share it with',
        body: (
          <>
            <p>
              We do not sell personal information, and we do not use it for advertising. Inside an organization, people
              see information according to their role: for example, parents see their own child’s grades and attendance,
              not anyone else’s.
            </p>
            <p>
              We may share information with service providers that help us run Shigjetademy, such as hosting, under
              agreements that protect it, or where the law requires us to.
            </p>
          </>
        ),
      },
      {
        id: 'children',
        heading: 'Children’s information',
        body: (
          <p>
            Many students in Shigjetademy are children. Their information is added by their school or academy, which is
            responsible for having the right basis and, where needed, parental consent to do so. We use it only to
            provide the service to that organization.
          </p>
        ),
      },
      {
        id: 'retention',
        heading: 'How long we keep it',
        body: (
          <p>
            We keep account and dashboard information for as long as the organization uses Shigjetademy. When an
            organization closes its account, we delete or return its data within a reasonable period, unless the law
            requires us to keep it longer. We keep demo requests only as long as needed to follow up on them.
          </p>
        ),
      },
      {
        id: 'your-rights',
        heading: 'Your rights',
        body: (
          <>
            <p>
              Depending on where you live, you can ask to access, correct, delete or export your personal information,
              or object to how it is used. If your information was added by a school or academy, contact them first; we
              will help them respond.
            </p>
            <p>To make a request, email us at {mail}.</p>
          </>
        ),
      },
      {
        id: 'changes',
        heading: 'Changes to this policy',
        body: (
          <p>
            If we change this policy, we will update the date at the top of this page. If the change is significant, we
            will also tell account holders by email.
          </p>
        ),
      },
    ],
  },

  terms: {
    title: 'Terms of Service',
    intro: 'The agreement between Shigjetademy and the organizations and people who use it.',
    updated: '9 October 2026',
    sections: [
      {
        id: 'agreement',
        heading: 'Agreement',
        body: (
          <p>
            By using Shigjetademy, you agree to these terms. If you use it on behalf of a school, academy or other
            organization, you confirm that you are allowed to accept these terms for that organization.
          </p>
        ),
      },
      {
        id: 'accounts',
        heading: 'Accounts',
        body: (
          <>
            <p>
              Accounts are created for organizations by Shigjetademy. Each organization is responsible for who it gives
              access to and for the roles those people have.
            </p>
            <p>
              Keep your password private and tell us straight away at {mail} if you think someone else has used your
              account.
            </p>
          </>
        ),
      },
      {
        id: 'your-data',
        heading: 'Your data',
        body: (
          <p>
            Your organization owns the information it puts into Shigjetademy. You give us permission to store and
            process it only to provide the service to you. You are responsible for having the right to add that
            information, including any consent needed from students or parents. Our{' '}
            <Link to="/privacy">Privacy Policy</Link> explains how we handle it.
          </p>
        ),
      },
      {
        id: 'acceptable-use',
        heading: 'Acceptable use',
        body: (
          <>
            <p>You agree not to:</p>
            <ul>
              <li>Use Shigjetademy for anything unlawful, or to harass or harm others.</li>
              <li>Upload content you have no right to share, or that contains malware.</li>
              <li>Try to access accounts or data that are not yours, or to break or overload the service.</li>
              <li>Copy, resell or reverse engineer the service.</li>
            </ul>
          </>
        ),
      },
      {
        id: 'fees',
        heading: 'Fees',
        body: (
          <p>
            Any fees for using Shigjetademy are agreed with your organization before you start. Fees that students pay
            your organization through the dashboard are between you and them; Shigjetademy only helps you record and
            track them.
          </p>
        ),
      },
      {
        id: 'availability',
        heading: 'Availability and changes',
        body: (
          <p>
            We work to keep Shigjetademy available and reliable, but we cannot promise it will never be interrupted. We
            may improve or change features over time. If we remove something your organization relies on, we will tell
            you in advance.
          </p>
        ),
      },
      {
        id: 'ending',
        heading: 'Ending your use',
        body: (
          <p>
            You can stop using Shigjetademy at any time. We may suspend or close an account that seriously or repeatedly
            breaks these terms. When an account closes, you can ask us to export your organization’s data before it is
            deleted.
          </p>
        ),
      },
      {
        id: 'liability',
        heading: 'Liability',
        body: (
          <p>
            Shigjetademy is provided as it is. To the extent the law allows, we are not liable for indirect losses, such
            as lost profits or lost data, arising from use of the service. Nothing in these terms limits liability that
            cannot be limited by law.
          </p>
        ),
      },
      {
        id: 'changes',
        heading: 'Changes to these terms',
        body: (
          <p>
            We may update these terms. We will change the date at the top of this page and, for significant changes, tell
            account holders by email before they take effect. Questions? Email {mail}.
          </p>
        ),
      },
    ],
  },

  security: {
    title: 'Security',
    intro: 'How Shigjetademy protects your organization’s accounts and data.',
    updated: '9 October 2026',
    sections: [
      {
        id: 'accounts',
        heading: 'Account security',
        body: (
          <ul>
            <li>
              Passwords are never stored in readable form. They are hashed with scrypt and a unique salt for every user.
            </li>
            <li>
              Sign-in sessions use a random token in a cookie that page scripts cannot read, and they expire
              automatically.
            </li>
            <li>Repeated failed sign-ins are blocked for a period, which slows down password-guessing attempts.</li>
            <li>There is no public sign-up: accounts are created for each organization by our team.</li>
          </ul>
        ),
      },
      {
        id: 'access',
        heading: 'Access by role',
        body: (
          <p>
            Owners, admins, teachers, students and parents each see only what their role needs. A teacher sees their own
            groups; a parent sees their own child’s information.
          </p>
        ),
      },
      {
        id: 'data',
        heading: 'Protecting data',
        body: (
          <ul>
            <li>We collect only the information needed to run the service.</li>
            <li>Each organization’s data is kept separate from every other organization’s.</li>
            <li>We do not sell data or use it for advertising, and the site has no tracking cookies.</li>
          </ul>
        ),
      },
      {
        id: 'you',
        heading: 'What you can do',
        body: (
          <ul>
            <li>Use a strong password that you do not use anywhere else.</li>
            <li>Give each person their own account, and remove access when someone leaves.</li>
            <li>Sign out on shared computers.</li>
          </ul>
        ),
      },
      {
        id: 'report',
        heading: 'Reporting a problem',
        body: (
          <p>
            If you think you have found a security issue, or that your account has been accessed by someone else, email
            us straight away at {mail}. Please give us a chance to fix an issue before you share it publicly. We will
            reply as quickly as we can.
          </p>
        ),
      },
    ],
  },
    },
  },
  sq: {
    contents: 'Në këtë faqe',
    lastUpdated: (date: string) => `Përditësuar më ${date}`,
    alsoSee: 'Shihni gjithashtu',
    and: ' dhe ',
    docs: {
  privacy: {
    title: 'Politika e privatësisë',
    intro: 'Çfarë të dhënash personale mbledh Shigjetademy, pse i mbledhim dhe çfarë zgjedhjesh keni.',
    updated: '9 tetor 2026',
    sections: [
      {
        id: 'who-we-are',
        heading: 'Kush jemi',
        body: (
          <>
            <p>
              Shigjetademy është një platformë për menaxhimin e arsimit për shkolla, akademi dhe qendra mësimi. Kjo politikë mbulon këtë faqe interneti dhe panelin e Shigjetademy.
            </p>
            <p>
              Shkollat dhe akademitë që përdorin Shigjetademy vendosin cilat të dhëna të nxënësve, prindërve dhe stafit fusin në të. Për këto të dhëna, organizata është
              kontrolluesi i të dhënave dhe Shigjetademy i përpunon në emër të saj. Për të dhënat që na jepni drejtpërdrejt, si një kërkesë për demo, Shigjetademy është kontrolluesi.
            </p>
          </>
        ),
      },
      {
        id: 'what-we-collect',
        heading: 'Të dhënat që mbledhim',
        body: (
          <>
            <p>
              <strong>Kur kërkoni një demo:</strong> emrin, adresën e emailit, emrin e organizatës, llojin dhe madhësinë e organizatës.
            </p>
            <p>
              <strong>Kur keni një llogari:</strong> emrin, adresën e emailit, organizatën dhe një version të fjalëkalimit të ruajtur në mënyrë të sigurt (hash). Fjalëkalimin nuk e ruajmë
              kurrë në formë të lexueshme.
            </p>
            <p>
              <strong>Të dhënat që organizatat shtojnë në panel:</strong> si të dhënat e kontaktit të nxënësve dhe familjeve, regjistrimet, oraret, prezenca, notat, materialet
              mësimore, faturat dhe statusi i pagesave, si dhe mesazhet.
            </p>
            <p>
              <strong>Kur hyni:</strong> një cookie sesioni që ju mban të identifikuar. Nuk përdorim cookies reklamash apo analitike.
            </p>
          </>
        ),
      },
      {
        id: 'how-we-use',
        heading: 'Si i përdorim',
        body: (
          <ul>
            <li>Për t’iu përgjigjur kërkesave për demo dhe për të krijuar llogarinë e organizatës suaj.</li>
            <li>Për t’i ofruar organizatës suaj panelin dhe veçoritë e tij.</li>
            <li>Për t’i mbajtur llogaritë të sigurta, për shembull duke kufizuar hyrjet e dështuara të përsëritura.</li>
            <li>Për t’ju kontaktuar për llogarinë tuaj dhe ndryshime të rëndësishme në shërbim.</li>
          </ul>
        ),
      },
      {
        id: 'sharing',
        heading: 'Me kë i ndajmë',
        body: (
          <>
            <p>
              Nuk shesim të dhëna personale dhe nuk i përdorim për reklama. Brenda një organizate, njerëzit shohin të dhënat sipas rolit të tyre: për shembull, prindërit shohin
              notat dhe prezencën e fëmijës së tyre, jo të askujt tjetër.
            </p>
            <p>
              Mund t’i ndajmë të dhënat me ofrues shërbimesh që na ndihmojnë të drejtojmë Shigjetademy, si hostimi, sipas marrëveshjeve që i mbrojnë, ose kur ligji na e kërkon.
            </p>
          </>
        ),
      },
      {
        id: 'children',
        heading: 'Të dhënat e fëmijëve',
        body: (
          <p>
            Shumë nxënës në Shigjetademy janë fëmijë. Të dhënat e tyre shtohen nga shkolla ose akademia e tyre, e cila është përgjegjëse të ketë bazën e duhur dhe, kur nevojitet,
            pëlqimin e prindërve për ta bërë këtë. I përdorim vetëm për t’i ofruar shërbimin asaj organizate.
          </p>
        ),
      },
      {
        id: 'retention',
        heading: 'Sa kohë i mbajmë',
        body: (
          <p>
            Të dhënat e llogarisë dhe të panelit i mbajmë për aq kohë sa organizata përdor Shigjetademy. Kur një organizatë mbyll llogarinë, i fshijmë ose ia kthejmë të dhënat
            brenda një periudhe të arsyeshme, përveç rasteve kur ligji kërkon t’i mbajmë më gjatë. Kërkesat për demo i mbajmë vetëm për aq sa nevojitet për t’u marrë me to.
          </p>
        ),
      },
      {
        id: 'your-rights',
        heading: 'Të drejtat tuaja',
        body: (
          <>
            <p>
              Në varësi të vendit ku jetoni, mund të kërkoni të shihni, korrigjoni, fshini ose eksportoni të dhënat tuaja personale, ose të kundërshtoni mënyrën si përdoren. Nëse të
              dhënat tuaja janë shtuar nga një shkollë ose akademi, kontaktojini fillimisht ata; ne do t’i ndihmojmë të përgjigjen.
            </p>
            <p>Për të bërë një kërkesë, na shkruani në {mail}.</p>
          </>
        ),
      },
      {
        id: 'changes',
        heading: 'Ndryshimet në këtë politikë',
        body: (
          <p>
            Nëse e ndryshojmë këtë politikë, do të përditësojmë datën në krye të kësaj faqeje. Nëse ndryshimi është i rëndësishëm, do t’i njoftojmë edhe mbajtësit e llogarive me email.
          </p>
        ),
      },
    ],
  },

  terms: {
    title: 'Kushtet e shërbimit',
    intro: 'Marrëveshja mes Shigjetademy dhe organizatave e njerëzve që e përdorin.',
    updated: '9 tetor 2026',
    sections: [
      {
        id: 'agreement',
        heading: 'Marrëveshja',
        body: (
          <p>
            Duke përdorur Shigjetademy, pranoni këto kushte. Nëse e përdorni në emër të një shkolle, akademie ose organizate tjetër, konfirmoni që keni të drejtë t’i pranoni këto
            kushte për atë organizatë.
          </p>
        ),
      },
      {
        id: 'accounts',
        heading: 'Llogaritë',
        body: (
          <>
            <p>
              Llogaritë krijohen për organizatat nga Shigjetademy. Çdo organizatë është përgjegjëse për se kujt i jep qasje dhe për rolet që kanë ata njerëz.
            </p>
            <p>
              Mbajeni fjalëkalimin privat dhe na njoftoni menjëherë në {mail} nëse mendoni se dikush tjetër e ka përdorur llogarinë tuaj.
            </p>
          </>
        ),
      },
      {
        id: 'your-data',
        heading: 'Të dhënat tuaja',
        body: (
          <p>
            Organizata juaj zotëron të dhënat që fut në Shigjetademy. Na jepni leje t’i ruajmë dhe t’i përpunojmë vetëm për t’ju ofruar shërbimin. Ju jeni përgjegjës të keni të
            drejtën për t’i shtuar ato të dhëna, përfshirë çdo pëlqim të nevojshëm nga nxënësit ose prindërit.{' '}
            <Link to="/privacy">Politika e privatësisë</Link> shpjegon si i trajtojmë.
          </p>
        ),
      },
      {
        id: 'acceptable-use',
        heading: 'Përdorimi i pranueshëm',
        body: (
          <>
            <p>Pranoni të mos:</p>
            <ul>
              <li>Përdorni Shigjetademy për diçka të paligjshme, ose për të ngacmuar apo dëmtuar të tjerët.</li>
              <li>Ngarkoni përmbajtje që nuk keni të drejtë ta ndani, ose që përmban malware.</li>
              <li>Përpiqeni të hyni në llogari ose të dhëna që nuk janë tuajat, ose ta prishni apo mbingarkoni shërbimin.</li>
              <li>Kopjoni, rishisni ose analizoni në mënyrë të kundërt shërbimin.</li>
            </ul>
          </>
        ),
      },
      {
        id: 'fees',
        heading: 'Tarifat',
        body: (
          <p>
            Çdo tarifë për përdorimin e Shigjetademy bihet dakord me organizatën tuaj para se të filloni. Tarifat që nxënësit i paguajnë organizatës suaj përmes panelit janë mes
            jush dhe tyre; Shigjetademy vetëm ju ndihmon t’i regjistroni dhe t’i ndiqni.
          </p>
        ),
      },
      {
        id: 'availability',
        heading: 'Disponueshmëria dhe ndryshimet',
        body: (
          <p>
            Punojmë që Shigjetademy të jetë i disponueshëm dhe i besueshëm, por nuk mund të premtojmë se nuk do të ndërpritet kurrë. Mund t’i përmirësojmë ose ndryshojmë veçoritë
            me kalimin e kohës. Nëse heqim diçka mbi të cilën mbështetet organizata juaj, do t’ju njoftojmë paraprakisht.
          </p>
        ),
      },
      {
        id: 'ending',
        heading: 'Ndërprerja e përdorimit',
        body: (
          <p>
            Mund të ndaloni së përdoruri Shigjetademy në çdo kohë. Mund ta pezullojmë ose mbyllim një llogari që shkel rëndë ose në mënyrë të përsëritur këto kushte. Kur një llogari
            mbyllet, mund të na kërkoni të eksportojmë të dhënat e organizatës suaj para se të fshihen.
          </p>
        ),
      },
      {
        id: 'liability',
        heading: 'Përgjegjësia',
        body: (
          <p>
            Shigjetademy ofrohet ashtu siç është. Për aq sa e lejon ligji, nuk mbajmë përgjegjësi për humbje të tërthorta, si fitime ose të dhëna të humbura, që vijnë nga përdorimi i
            shërbimit. Asgjë në këto kushte nuk kufizon përgjegjësinë që nuk mund të kufizohet me ligj.
          </p>
        ),
      },
      {
        id: 'changes',
        heading: 'Ndryshimet në këto kushte',
        body: (
          <p>
            Mund t’i përditësojmë këto kushte. Do të ndryshojmë datën në krye të kësaj faqeje dhe, për ndryshime të rëndësishme, do t’i njoftojmë mbajtësit e llogarive me email para se
            të hyjnë në fuqi. Keni pyetje? Shkruani në {mail}.
          </p>
        ),
      },
    ],
  },

  security: {
    title: 'Siguria',
    intro: 'Si i mbron Shigjetademy llogaritë dhe të dhënat e organizatës suaj.',
    updated: '9 tetor 2026',
    sections: [
      {
        id: 'accounts',
        heading: 'Siguria e llogarisë',
        body: (
          <ul>
            <li>Fjalëkalimet nuk ruhen kurrë në formë të lexueshme. Ato kalojnë në hash me scrypt dhe një salt unik për çdo përdorues.</li>
            <li>Sesionet e hyrjes përdorin një token të rastësishëm në një cookie që skriptet e faqes nuk mund ta lexojnë, dhe skadojnë automatikisht.</li>
            <li>Hyrjet e dështuara të përsëritura bllokohen për një periudhë, gjë që ngadalëson përpjekjet për të gjetur fjalëkalimin.</li>
            <li>Nuk ka regjistrim publik: llogaritë krijohen për çdo organizatë nga ekipi ynë.</li>
          </ul>
        ),
      },
      {
        id: 'access',
        heading: 'Qasja sipas rolit',
        body: (
          <p>
            Pronarët, administratorët, mësuesit, nxënësit dhe prindërit shohin secili vetëm atë që i duhet rolit të tyre. Një mësues sheh grupet e veta; një prind sheh të dhënat e
            fëmijës së vet.
          </p>
        ),
      },
      {
        id: 'data',
        heading: 'Mbrojtja e të dhënave',
        body: (
          <ul>
            <li>Mbledhim vetëm të dhënat e nevojshme për të funksionuar shërbimi.</li>
            <li>Të dhënat e çdo organizate mbahen të ndara nga ato të çdo organizate tjetër.</li>
            <li>Nuk shesim të dhëna dhe nuk i përdorim për reklama, dhe faqja nuk ka cookies gjurmimi.</li>
          </ul>
        ),
      },
      {
        id: 'you',
        heading: 'Çfarë mund të bëni ju',
        body: (
          <ul>
            <li>Përdorni një fjalëkalim të fortë që nuk e përdorni askund tjetër.</li>
            <li>Jepini çdo personi llogarinë e vet dhe hiqni qasjen kur dikush largohet.</li>
            <li>Dilni nga llogaria në kompjuterë të përbashkët.</li>
          </ul>
        ),
      },
      {
        id: 'report',
        heading: 'Raportimi i një problemi',
        body: (
          <p>
            Nëse mendoni se keni gjetur një problem sigurie, ose se dikush tjetër ka hyrë në llogarinë tuaj, na shkruani menjëherë në {mail}. Ju lutemi na jepni mundësinë ta
            rregullojmë problemin para se ta bëni publik. Do t’ju përgjigjemi sa më shpejt që të mundemi.
          </p>
        ),
      },
    ],
  },
    },
  },
})
