import { Link } from '@tanstack/react-router'
import { defineMessages } from '#/lib/i18n'

/* Written to match the dashboard as it is: the menu names below are the ones people see. Update a step in both languages when its screen changes. */
export const guideMessages = defineMessages({
  en: {
    pageTitle: 'Guide · Shigjetademy',
    titleStart: 'Set up Shigjetademy,',
    titleEnd: 'step by step.',
    intro: 'From creating your account to collecting fees: what to set up, in the order that works best.',
    contents: 'On this page',
    steps: [
  {
    id: 'account',
    heading: 'Create your account',
    body: (
      <>
        <p>
          Choose <Link to="/signup">Sign up</Link> and enter your first name, last name, work email and a password. Then set up your organization: its name, what kind of
          organization it is (school, kindergarten, academy, training centre or independent lecturer), its country and its currency.
        </p>
        <p>You become the organization’s owner. You can belong to more than one organization and switch between them from the dashboard.</p>
      </>
    ),
  },
  {
    id: 'organization',
    heading: 'Set up your organization',
    body: (
      <>
        <p>Start with the basics everything else depends on:</p>
        <ul>
          <li>
            <strong>Organization profile:</strong> your name, type, country, currency and contact details.
          </li>
          <li>
            <strong>Locations and departments:</strong> the places you teach in, their rooms, and how you are organised.
          </li>
          <li>
            <strong>Academic periods:</strong> your school year, its terms and its holidays, so timetables and reports know which weeks count.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'team',
    heading: 'Add your team',
    body: (
      <>
        <p>
          In <strong>Lecturers</strong>, add each lecturer’s profile and invite them by email so they can sign in. Administrators join through an invitation too, and you
          choose which parts of the dashboard each one manages, such as students, payments or tests.
        </p>
        <p>An invitation is a link sent by email. You can resend or revoke it until it is accepted.</p>
      </>
    ),
  },
  {
    id: 'courses',
    heading: 'Create courses and groups',
    body: (
      <>
        <p>
          In <strong>Courses</strong>, add what you teach. Then, in <strong>Groups</strong>, open a group for each class you run, with its lecturer, room and seat limit.
        </p>
        <p>Registers, materials, assignments, tests and grades all belong to a group, so this is the step the rest builds on.</p>
      </>
    ),
  },
  {
    id: 'students',
    heading: 'Add students and families',
    body: (
      <>
        <p>
          In <strong>Students &amp; enrolment</strong>, add each student and enrol them in their groups. Invite a student by email when they should sign in themselves;
          younger children can stay without a login.
        </p>
        <p>Link parents or guardians to their children. Each parent signs in to see their own children’s timetable, attendance, work, results and payments.</p>
      </>
    ),
  },
  {
    id: 'timetable',
    heading: 'Build the timetable',
    body: (
      <p>
        In <strong>Timetable</strong>, place each group into the week. Clashes between rooms and lecturers show as you plan, and every session gets its own register.
      </p>
    ),
  },
  {
    id: 'teaching',
    heading: 'Run the teaching day',
    body: (
      <ul>
        <li>
          <strong>Attendance:</strong> lecturers take the register for each session.
        </li>
        <li>
          <strong>Lessons:</strong> plan each session’s topic and note what was covered.
        </li>
        <li>
          <strong>Learning materials:</strong> share files, notes and links with a course or group.
        </li>
        <li>
          <strong>Assignments:</strong> set work with a due date, collect what students hand in, and mark it with feedback.
        </li>
        <li>
          <strong>Tests:</strong> record results for a paper test, or set an online test that students take in Shigjetademy within the times you choose.
        </li>
        <li>
          <strong>Grades</strong> fill in from marked assignments and tests, and <strong>Performance &amp; reports</strong> show progress per student and per group.
        </li>
        <li>
          <strong>Messages</strong> and announcements keep lecturers, students and families in touch.
        </li>
      </ul>
    ),
  },
  {
    id: 'payments',
    heading: 'Collect fees',
    body: (
      <p>
        In <strong>Payments &amp; invoicing</strong>, set the payment terms for each course: one payment, monthly, yearly or your own instalments. Enrolled students get their
        invoices, families pay online, and receipts are kept. <strong>Financial records</strong> brings payments, refunds and expenses together, with an export.
      </p>
    ),
  },
  {
    id: 'roles',
    heading: 'Who sees what',
    body: (
      <>
        <p>Everyone signs in to the same dashboard, but each person sees only what belongs to their role:</p>
        <ul>
          <li>
            <strong>Owner:</strong> everything in the organization, including its settings and its team.
          </li>
          <li>
            <strong>Administrator:</strong> the parts of the dashboard the owner gave them.
          </li>
          <li>
            <strong>Lecturer:</strong> the groups they teach, with their registers, work and results.
          </li>
          <li>
            <strong>Student:</strong> their own timetable, materials, assignments, tests, results and payments.
          </li>
          <li>
            <strong>Parent or guardian:</strong> the same, for each of their linked children.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'help',
    heading: 'Need a hand?',
    body: (
      <p>
        The <Link to="/resources">FAQ</Link> answers the common questions. For anything else, <Link to="/contact">contact us</Link> and we will help you set up.
      </p>
    ),
  },
    ],
  },
  sq: {
    pageTitle: 'Udhëzuesi · Shigjetademy',
    titleStart: 'Konfiguroni Shigjetademy,',
    titleEnd: 'hap pas hapi.',
    intro: 'Nga krijimi i llogarisë te mbledhja e pagesave: çfarë të konfiguroni, në rendin që funksionon më mirë.',
    contents: 'Në këtë faqe',
    steps: [
  {
    id: 'account',
    heading: 'Krijoni llogarinë tuaj',
    body: (
      <>
        <p>
          Zgjidhni <Link to="/signup">Regjistrohu</Link> dhe shkruani emrin, mbiemrin, emailin e punës dhe një fjalëkalim. Pastaj krijoni organizatën tuaj: emrin, çfarë lloji
          organizate është (shkollë, kopsht, akademi, qendër trajnimi ose ligjërues i pavarur), shtetin dhe monedhën.
        </p>
        <p>Ju bëheni pronari i organizatës. Mund të bëni pjesë në më shumë se një organizatë dhe të kaloni mes tyre nga paneli.</p>
      </>
    ),
  },
  {
    id: 'organization',
    heading: 'Konfiguroni organizatën',
    body: (
      <>
        <p>Filloni me bazat nga të cilat varet gjithçka tjetër:</p>
        <ul>
          <li>
            <strong>Profili i organizatës:</strong> emri, lloji, shteti, monedha dhe të dhënat e kontaktit.
          </li>
          <li>
            <strong>Vendndodhjet dhe departamentet:</strong> vendet ku jepni mësim, sallat e tyre dhe si jeni të organizuar.
          </li>
          <li>
            <strong>Periudhat akademike:</strong> viti shkollor, semestrat dhe pushimet, që oraret dhe raportet të dinë cilat javë llogariten.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'team',
    heading: 'Shtoni ekipin tuaj',
    body: (
      <>
        <p>
          Te <strong>Ligjëruesit</strong>, shtoni profilin e çdo ligjëruesi dhe ftojeni me email që të mund të hyjë. Edhe administratorët bashkohen përmes një ftese, dhe ju
          zgjidhni cilat pjesë të panelit menaxhon secili, si nxënësit, pagesat ose testet.
        </p>
        <p>Një ftesë është një lidhje e dërguar me email. Mund ta ridërgoni ose ta anuloni derisa të pranohet.</p>
      </>
    ),
  },
  {
    id: 'courses',
    heading: 'Krijoni kurse dhe grupe',
    body: (
      <>
        <p>
          Te <strong>Kurset</strong>, shtoni atë që jepni. Pastaj, te <strong>Grupet</strong>, hapni një grup për çdo klasë që zhvilloni, me ligjëruesin, sallën dhe kufirin e vendeve.
        </p>
        <p>Regjistrat, materialet, detyrat, testet dhe notat i përkasin të gjitha një grupi, kështu që ky është hapi mbi të cilin ndërtohet pjesa tjetër.</p>
      </>
    ),
  },
  {
    id: 'students',
    heading: 'Shtoni nxënësit dhe familjet',
    body: (
      <>
        <p>
          Te <strong>Nxënësit &amp; regjistrimi</strong>, shtoni çdo nxënës dhe regjistrojeni në grupet e tij. Ftoni një nxënës me email kur duhet të hyjë vetë;
          fëmijët më të vegjël mund të mbeten pa llogari.
        </p>
        <p>Lidhni prindërit ose kujdestarët me fëmijët e tyre. Çdo prind hyn për të parë orarin, prezencën, punën, rezultatet dhe pagesat e fëmijëve të vet.</p>
      </>
    ),
  },
  {
    id: 'timetable',
    heading: 'Ndërtoni orarin',
    body: (
      <p>
        Te <strong>Orari</strong>, vendosni çdo grup në javë. Përplasjet mes sallave dhe ligjëruesve shfaqen ndërsa planifikoni, dhe çdo orë merr regjistrin e vet.
      </p>
    ),
  },
  {
    id: 'teaching',
    heading: 'Drejtoni ditën mësimore',
    body: (
      <ul>
        <li>
          <strong>Prezenca:</strong> ligjëruesit marrin regjistrin për çdo orë.
        </li>
        <li>
          <strong>Orët mësimore:</strong> planifikoni temën e çdo ore dhe shënoni çfarë u mbulua.
        </li>
        <li>
          <strong>Materialet mësimore:</strong> ndani skedarë, shënime dhe lidhje me një kurs ose grup.
        </li>
        <li>
          <strong>Detyrat:</strong> caktoni punë me afat, mblidhni atë që dorëzojnë nxënësit dhe vlerësojeni me koment.
        </li>
        <li>
          <strong>Testet:</strong> regjistroni rezultatet e një testi në letër, ose caktoni një test online që nxënësit e bëjnë në Shigjetademy brenda orareve që zgjidhni.
        </li>
        <li>
          <strong>Notat</strong> plotësohen nga detyrat dhe testet e vlerësuara, dhe <strong>Performanca &amp; raportet</strong> tregojnë përparimin për çdo nxënës dhe grup.
        </li>
        <li>
          <strong>Mesazhet</strong> dhe njoftimet mbajnë në kontakt ligjëruesit, nxënësit dhe familjet.
        </li>
      </ul>
    ),
  },
  {
    id: 'payments',
    heading: 'Mblidhni pagesat',
    body: (
      <p>
        Te <strong>Pagesat &amp; faturimi</strong>, caktoni kushtet e pagesës për çdo kurs: një pagesë, mujore, vjetore ose këstet tuaja. Nxënësit e regjistruar marrin
        faturat, familjet paguajnë online dhe dëftesat ruhen. <strong>Të dhënat financiare</strong> bashkojnë pagesat, rimbursimet dhe shpenzimet, me eksport.
      </p>
    ),
  },
  {
    id: 'roles',
    heading: 'Kush sheh çfarë',
    body: (
      <>
        <p>Të gjithë hyjnë në të njëjtin panel, por secili sheh vetëm atë që i përket rolit të vet:</p>
        <ul>
          <li>
            <strong>Pronari:</strong> gjithçka në organizatë, përfshirë cilësimet dhe ekipin.
          </li>
          <li>
            <strong>Administratori:</strong> pjesët e panelit që i ka dhënë pronari.
          </li>
          <li>
            <strong>Ligjëruesi:</strong> grupet që jep, me regjistrat, punën dhe rezultatet e tyre.
          </li>
          <li>
            <strong>Nxënësi:</strong> orari, materialet, detyrat, testet, rezultatet dhe pagesat e veta.
          </li>
          <li>
            <strong>Prindi ose kujdestari:</strong> e njëjta gjë, për secilin nga fëmijët e lidhur.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'help',
    heading: 'Ju duhet ndihmë?',
    body: (
      <p>
        <Link to="/resources">Pyetjet e shpeshta</Link> u përgjigjen pyetjeve të zakonshme. Për çdo gjë tjetër, <Link to="/contact">na kontaktoni</Link> dhe do t’ju ndihmojmë me konfigurimin.
      </p>
    ),
  },
    ],
  },
})
