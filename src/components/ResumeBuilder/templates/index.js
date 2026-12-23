export const JAKE_RESUME_TEMPLATE = `%-------------------------
% Resume in Latex
% Author : Jake Gutierrez (Updated Layout)
% Based off of: https://github.com/sb2nov/resume
% License : MIT
%------------------------

\\documentclass[letterpaper,10pt]{article}

\\usepackage{latexsym}
\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage{marvosym}
\\usepackage[usenames,dvipsnames]{color}
\\usepackage{verbatim}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\usepackage{fancyhdr}
\\usepackage[english]{babel}
\\usepackage{tabularx}
\\usepackage{fontawesome5}
\\input{glyphtounicode}

\\pagestyle{fancy}
\\fancyhf{} % clear all header and footer fields
\\fancyfoot{}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}
\\setlength{\\footskip}{4.1pt}

% Margins tuned for balanced 1-page layout
\\addtolength{\\oddsidemargin}{-0.55in}
\\addtolength{\\evensidemargin}{-0.55in}
\\addtolength{\\textwidth}{1.1in}
\\addtolength{\\topmargin}{-0.68in}
\\addtolength{\\textheight}{1.36in}

\\urlstyle{same}
\\raggedbottom
\\raggedright
\\setlength{\\tabcolsep}{0in}

% Sections formatting
\\titleformat{\\section}{
  \\vspace{-5.5pt}\\scshape\\raggedright\\large
}{}{0em}{}[\\color{black}\\titlerule \\vspace{-4pt}]

% Ensure generated PDF is machine readable / ATS parsable
\\pdfgentounicode=1

%-------------------------
% Custom commands
\\newcommand{\\resumeItem}[1]{
  \\item\\small{
    {#1 \\vspace{-1pt}}
  }
}

\\newcommand{\\resumeSubheading}[4]{
  \\vspace{-1pt}\\item
    \\begin{tabular*}{1.0\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}
      \\textbf{#1} & #2 \\\\
      \\textit{\\small #3} & \\textit{\\small #4} \\\\
    \\end{tabular*}\\vspace{-3pt}
}

\\newcommand{\\resumeSubSubheading}[2]{
    \\vspace{-1pt}\\item
    \\begin{tabular*}{1.0\\textwidth}{l@{\\extracolsep{\\fill}}r}
      \\textit{\\small #1} & \\textit{\\small #2} \\\\
    \\end{tabular*}\\vspace{-3pt}
}

\\newcommand{\\resumeProjectHeading}[2]{
    \\vspace{2pt}\\item
    \\begin{tabular*}{1.0\\textwidth}{l@{\\extracolsep{\\fill}}r}
      \\small #1 & \\small #2 \\\\
    \\end{tabular*}\\vspace{-2.5pt}
}

\\newcommand{\\resumeSubItem}[1]{\\resumeItem{#1}\\vspace{-4pt}}

\\renewcommand\\labelitemii{$\\vcenter{\\hbox{\\tiny$\\bullet$}}$}

\\newcommand{\\resumeSubHeadingListStart}{\\begin{itemize}[leftmargin=0.0in, label={}, itemsep=1pt, parsep=0pt, topsep=1pt]}
\\newcommand{\\resumeSubHeadingListEnd}{\\end{itemize}\\vspace{-2pt}}
\\newcommand{\\resumeItemListStart}{\\begin{itemize}[leftmargin=0.17in, itemsep=1pt, parsep=0pt, topsep=1.5pt]}
\\newcommand{\\resumeItemListEnd}{\\end{itemize}\\vspace{0.5pt}}

%-------------------------------------------
%%%%%%  RESUME STARTS HERE  %%%%%%%%%%%%%%%%%%%%%%%%%%%%

\\begin{document}

\\begin{center}
    \\textbf{\\Huge First Last} \\\\ \\vspace{3pt}
    \\small \\faPhone\\ +1 (555) 000-0000 $|$ \\faEnvelope\\ \\href{mailto:email@example.com}{email@example.com} $|$
    \\faLinkedin\\ \\href{https://linkedin.com/in/username}{linkedin.com/in/username} $|$
    \\faGithub\\ \\href{https://github.com/username}{github.com/username} $|$
    \\faGlobe\\ \\href{https://example.com}{example.com}
\\end{center}
\\vspace{-2pt}

%-----------EDUCATION-----------
\\section{Education}
  \\resumeSubHeadingListStart
    \\resumeSubheading
      {University Name}{City, State}
      {B.Tech in Computer Science and Engineering; \\textbf{CGPA: X.X / 10.0}}{Expected May 2028}
    \\resumeSubheading
      {Senior Secondary School (CBSE)}{City, State}
      {Class XII (Senior Secondary); \\textbf{Score: XX.X\\%}}{2024}
    \\resumeSubheading
      {Secondary School (CBSE)}{City, State}
      {Class X (Secondary); \\textbf{Score: XX.X\\%}}{2022}
  \\resumeSubHeadingListEnd

%-----------EXPERIENCE-----------
\\section{Experience}
  \\resumeSubHeadingListStart

    \\resumeSubheading
      {Company Name}{City, State (Hybrid)}
      {Software Engineering Intern}{Month Year -- Present}
      \\resumeItemListStart
        \\resumeItem{Designed and shipped a client-side SDK with REST API ingestion, JWT authentication, and end-to-end API testing to secure endpoints and streamline onboarding.}
        \\resumeItem{Built a B2B client dashboard and internal admin dashboard using React and React Query, authoring automated unit tests in Jest across the SDLC.}
        \\resumeItem{Engineered modular application architectures and conducted impact analysis to evaluate technical trade-offs and align deliverables with business requirements.}
      \\resumeItemListEnd

  \\resumeSubHeadingListEnd

%-----------PROJECTS-----------
\\section{Projects}
    \\resumeSubHeadingListStart

      \\vspace{-2pt}
      \\resumeProjectHeading
          {\\href{https://example.com}{\\textbf{Project Name} {\\scriptsize\\faExternalLink*}} $|$ \\emph{Python, FastAPI, Go, PostgreSQL} $|$ \\faGithub\\ \\href{https://github.com/username/repo}{\\textbf{GitHub}}}{Month Year -- Present}
          \\resumeItemListStart
            \\resumeItem{Architected a scalable full-stack system utilizing modern frameworks, reducing query latency by X\\%.}
            \\resumeItem{Integrated automated REST APIs and backend microservices with rigorous test coverage to ensure high availability.}
          \\resumeItemListEnd

    \\resumeSubHeadingListEnd

%-----------TECHNICAL SKILLS-----------
\\section{Technical Skills}
 \\begin{itemize}[leftmargin=0.0in, label={}, itemsep=0pt, parsep=0pt, topsep=2pt]
    \\small{\\item{
     \\textbf{Languages}: Python, SQL, Go, Java, C/C++, TypeScript, JavaScript, Bash \\\\[2.5pt]
     \\textbf{Frameworks \\& Tools}: React, Next.js, Node.js, FastAPI, PostgreSQL, Redis, Docker, Git, Linux \\\\[2.5pt]
     \\textbf{Engineering Competencies}: Application Design, Database Modeling, REST APIs, Unit Testing (Jest), Performance Tuning
    }}
 \\end{itemize}
\\vspace{-1pt}

%-----------CERTIFICATIONS, HONORS & LEADERSHIP-----------
\\section{Certifications, Honors \\& Leadership}
  \\begin{itemize}[leftmargin=0.0in, label={}, itemsep=3pt, parsep=0pt, topsep=2pt]
    \\small{\\item{\\href{https://example.com/cert}{\\textbf{Certification Title} {\\scriptsize\\faExternalLink*}} (Year): Brief description of covered technologies and competencies.}}
    \\small{\\item{\\textbf{Competition / Honor} (Year): Shortlisted among top teams for competitive technical proposal.}}
    \\small{\\item{\\textbf{Leadership Role -- Organization} (Month Year -- Present): Directed cross-functional engineering initiatives and CI/CD operations.}}
  \\end{itemize}

%-------------------------------------------
\\end{document}
`;

export const MODERN_TECH_TEMPLATE = `\\documentclass[letterpaper,10pt]{article}
\\usepackage[utf8]{inputenc}
\\usepackage{geometry}
\\geometry{a4paper, margin=0.6in}
\\usepackage{titlesec}
\\usepackage{enumitem}
\\usepackage{hyperref}
\\usepackage{xcolor}

\\definecolor{primary}{RGB}{98, 0, 238}
\\definecolor{darkgray}{RGB}{50, 50, 50}

\\hypersetup{
    colorlinks=true,
    linkcolor=primary,
    urlcolor=primary,
}

\\titleformat{\\section}{\\large\\bfseries\\color{primary}}{}{0em}{}[\\titlerule]
\\titlespacing*{\\section}{0pt}{8pt}{4pt}

\\setlist[itemize]{leftmargin=*,noitemsep,topsep=2pt}

\\begin{document}
\\pagestyle{empty}

% HEADER
\\begin{center}
    {\\Huge\\bfseries First Last} \\\\[3pt]
    \\small\\color{darkgray}
    Email: \\href{mailto:email@example.com}{email@example.com} \\; | \\;
    LinkedIn: \\href{https://linkedin.com/in/username}{in/username} \\; | \\;
    GitHub: \\href{https://github.com/username}{github.com/username}
\\end{center}

\\section{Profile Summary}
Software Engineer specializing in full-stack platforms, distributed systems, and intelligent applications. Experienced in architecting production-grade interfaces, high-concurrency databases, and automated pipelines.

\\section{Technical Stack}
\\begin{itemize}
    \\item \\textbf{Languages:} Python, JavaScript, TypeScript, Go, C++, SQL
    \\item \\textbf{Frameworks:} React, Next.js, Node.js, Express, FastAPI
    \\item \\textbf{Databases \\& Cloud:} PostgreSQL, AWS S3, Docker, Git, Vercel
\\end{itemize}

\\section{Experience}
\\textbf{Company Name} \\hfill \\textbf{Month Year -- Month Year} \\\\
\\emph{Job Title / Role}
\\begin{itemize}
    \\item Engineered scalable web applications with automated data sync and serverless architecture.
    \\item Reduced query latency and optimized relational schemas in PostgreSQL.
\\end{itemize}

\\section{Featured Projects}
\\textbf{Project Title} $|$ \\emph{Tech Stack} \\hfill \\href{https://github.com/username/repo}{Code}
\\begin{itemize}
    \\item Designed robust pipeline processing high-throughput data streams with low latency.
    \\item Built end-to-end classification system achieving high precision on benchmarks.
\\end{itemize}

\\section{Education}
\\textbf{University Name} \\hfill \\textbf{Expected Year} \\\\
\\emph{Degree in Computer Science}

\\end{document}
`;

export const MINIMAL_TEMPLATE = `\\documentclass[letterpaper,10pt]{article}
\\usepackage[margin=0.5in]{geometry}
\\usepackage{hyperref}
\\usepackage{enumitem}

\\hypersetup{colorlinks=true, urlcolor=black}
\\setlist{nosep}

\\begin{document}
\\pagestyle{empty}

\\begin{center}
{\\textbf{\\LARGE FIRST LAST}} \\\\
\\vspace{2pt}
email@example.com \\; | \\; \\href{https://github.com/username}{github.com/username} \\; | \\; \\href{https://linkedin.com/in/username}{in/username}
\\end{center}
\\vspace{-4pt}
\\hrule
\\vspace{6pt}

\\textbf{TECHNICAL SKILLS} \\\\
\\textbf{Languages:} Java, Python, Go, C/C++, JavaScript, SQL \\\\
\\textbf{Frameworks \\& Tools:} React, Next.js, Node.js, FastAPI, PostgreSQL, AWS S3, Docker, Git

\\vspace{6pt}
\\textbf{EXPERIENCE} \\\\
\\textbf{Company Name} \\hfill Month Year -- Month Year \\\\
\\emph{Software Engineer}
\\begin{itemize}[leftmargin=*]
  \\item Developed distributed cloud applications integrating automated synchronization and APIs.
  \\item Implemented responsive user interfaces with micro-animations and clean architecture.
\\end{itemize}

\\vspace{6pt}
\\textbf{SELECTED PROJECTS} \\\\
\\textbf{Project Title} -- Python, REST API, Machine Learning \\hfill \\href{https://github.com/username/repo}{GitHub}
\\begin{itemize}[leftmargin=*]
  \\item Built real-time detection tool analyzing DOM structures to intercept threats instantaneously.
  \\item Integrated scalable REST API ensuring low-latency threat analysis and seamless communication.
\\end{itemize}

\\vspace{6pt}
\\textbf{EDUCATION} \\\\
\\textbf{Bachelor of Technology in Computer Science} \\hfill Month Year \\\\
Core: Data Structures, Distributed Computing, Database Systems, Computer Networks

\\end{document}
`;

export const TEMPLATES = [
  { key: "jake-resume", name: "Jake's Resume (Industry Standard ATS)", template: JAKE_RESUME_TEMPLATE },
  { key: "modern-tech", name: "Modern Tech (Purple Accent)", template: MODERN_TECH_TEMPLATE },
  { key: "minimal-ats", name: "Minimalist High-Density ATS", template: MINIMAL_TEMPLATE },
];
