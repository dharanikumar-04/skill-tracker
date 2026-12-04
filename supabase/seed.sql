-- seed.sql
-- Idempotent 12-week, 6-phase ethical hacking curriculum seed data.
-- Contains NO credentials, NO passwords, and NO secrets.

insert into public.roadmaps (id, title, description, duration_weeks)
values (
  '10000000-0000-4000-8000-000000000001',
  '12-Week Ethical Hacking & Defensive Security Track',
  'Structured six-phase curriculum for Dharanikumar, mentored by Professor George Gabriel Richard Roy. All practical labs run strictly within explicitly authorized training environments.',
  12
)
on conflict (id) do nothing;

-- Six phases across 12 weeks
insert into public.phases (id, roadmap_id, title, description, objectives, week_start, week_end, position)
values
  (
    '20000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000001',
    'Foundations',
    'Networking, Linux, command line, and computing fundamentals required for security engineering.',
    array[
      'Navigate Linux filesystems, permissions, processes, and systemd services',
      'Explain TCP/IP, DNS, HTTP, subnetting, and packet flow',
      'Automate routine diagnostics using shell scripting'
    ],
    1, 2, 1
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000001',
    'Core Security',
    'Security principles, cryptography basics, vulnerability classes, and defensive concepts.',
    array[
      'Apply CIA triad, least privilege, and threat modeling',
      'Distinguish symmetric encryption, asymmetric cryptography, hashing, and TLS',
      'Document defensive mitigations for common host weaknesses'
    ],
    3, 4, 2
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000001',
    'Ethical Hacking Fundamentals',
    'Methodology, scoping, reconnaissance, enumeration, and authorized testing discipline.',
    array[
      'Define rules of engagement and authorization boundaries before testing',
      'Perform structured passive and active enumeration inside lab ranges',
      'Write reproducible technical findings with clear evidence'
    ],
    5, 6, 3
  ),
  (
    '20000000-0000-4000-8000-000000000004',
    '10000000-0000-4000-8000-000000000001',
    'Web Application Security',
    'HTTP mechanics, session management, authentication flaws, and OWASP web vulnerabilities.',
    array[
      'Trace HTTP requests, cookies, CORS, and session tokens',
      'Identify injection, broken access control, and authentication weaknesses in lab apps',
      'Propose code-level remediation for each discovered flaw'
    ],
    7, 8, 4
  ),
  (
    '20000000-0000-4000-8000-000000000005',
    '10000000-0000-4000-8000-000000000001',
    'Practical Security Labs',
    'Guided multi-step practical exercises in isolated, explicitly authorized lab environments.',
    array[
      'Chain enumeration and validation steps methodically inside isolated targets',
      'Maintain accurate timestamps, command logs, and screenshot evidence',
      'Verify remediation effectiveness after defensive fixes'
    ],
    9, 10, 5
  ),
  (
    '20000000-0000-4000-8000-000000000006',
    '10000000-0000-4000-8000-000000000001',
    'Final Project & Assessment',
    'Capstone security assessment, executive and technical documentation, evidence portfolio, and professor evaluation.',
    array[
      'Execute a scoped end-to-end authorized lab assessment',
      'Deliver an evidence-backed report with prioritized remediations',
      'Complete final skill verification and milestone defense'
    ],
    11, 12, 6
  )
on conflict (id) do nothing;

-- Core skills
insert into public.skills (id, name, description, category)
values
  ('30000000-0000-4000-8000-000000000001', 'Linux Administration & CLI', 'Navigating shells, permissions, process inspection, and service logs.', 'Foundations'),
  ('30000000-0000-4000-8000-000000000002', 'TCP/IP & Packet Analysis', 'Interpreting IP routing, TCP handshakes, DNS resolution, and packet captures.', 'Networking'),
  ('30000000-0000-4000-8000-000000000003', 'Applied Cryptography & TLS', 'Understanding hashing, symmetric/asymmetric ciphers, and certificate chains.', 'Core Security'),
  ('30000000-0000-4000-8000-000000000004', 'Threat Modeling & Defense', 'Identifying trust boundaries, attack surfaces, and least-privilege controls.', 'Core Security'),
  ('30000000-0000-4000-8000-000000000005', 'Authorized Reconnaissance', 'Scoping, passive OSINT, and controlled service enumeration within rules of engagement.', 'Methodology'),
  ('30000000-0000-4000-8000-000000000006', 'HTTP & Session Security', 'Analyzing cookies, JWTs, CSRF protections, and authentication flows.', 'Web Security'),
  ('30000000-0000-4000-8000-000000000007', 'Access Control & Injection Testing', 'Evaluating IDOR, SQLi, XSS, and server-side validation flaws safely.', 'Web Security'),
  ('30000000-0000-4000-8000-000000000008', 'Technical Reporting & Evidence', 'Writing reproducible findings, risk context, and actionable remediation steps.', 'Communication')
on conflict (id) do nothing;

insert into public.phase_skills (phase_id, skill_id)
values
  ('20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001'),
  ('20000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000002'),
  ('20000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000003'),
  ('20000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000004'),
  ('20000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000005'),
  ('20000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000006'),
  ('20000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000007'),
  ('20000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000005'),
  ('20000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000007'),
  ('20000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000008')
on conflict do nothing;

-- Tasks across the 6 phases
insert into public.tasks (id, phase_id, title, description, acceptance_criteria, priority, position)
values
  (
    '40000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    'Linux Permissions & Process Audit',
    'Inspect file permissions, SUID binaries, active sockets, and systemd unit files in your local Linux VM.',
    'Document at least 5 permission checks, explain octal modes, and attach terminal output.',
    'high', 1
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000001',
    'TCP/IP Handshake & DNS Trace',
    'Capture and annotate a local DNS lookup and TCP 3-way handshake using tcpdump or Wireshark.',
    'Identify SYN, SYN-ACK, ACK sequence numbers and DNS query/response records.',
    'medium', 2
  ),
  (
    '40000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000002',
    'TLS Certificate & Hashing Lab Notes',
    'Verify certificate chains on a local test service and compare SHA-256 vs Argon2 password hashing.',
    'Explain why salted slow hashes are required for passwords and how trust chains validate.',
    'high', 1
  ),
  (
    '40000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000003',
    'Rules of Engagement & Scoping Brief',
    'Draft a concise Rules of Engagement checklist for an authorized lab engagement.',
    'Include explicit target CIDRs, out-of-scope exclusions, emergency contact, and logging rules.',
    'high', 1
  ),
  (
    '40000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000004',
    'HTTP Session & Access Control Walkthrough',
    'Trace authentication cookies and test role-isolation boundaries in the local training web app.',
    'Verify HttpOnly/SameSite flags and document one broken access control remediation.',
    'critical', 1
  ),
  (
    '40000000-0000-4000-8000-000000000006',
    '20000000-0000-4000-8000-000000000005',
    'Multi-Service Lab Enumeration Log',
    'Execute structured service enumeration against the isolated Docker lab range.',
    'Provide clean command logs, service versions, and prioritized attack surface summary.',
    'high', 1
  ),
  (
    '40000000-0000-4000-8000-000000000007',
    '20000000-0000-4000-8000-000000000006',
    'Capstone Assessment Report & Portfolio',
    'Compile verified findings, remediation verification, and lessons learned into the final report.',
    'All findings include severity rationale, reproduction steps, evidence, and code/config fix.',
    'critical', 1
  )
on conflict (id) do nothing;

-- Authorized labs
insert into public.labs (id, phase_id, title, objective, instructions, safety_scope, environment_details, completion_criteria, position)
values
  (
    '50000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    'Lab 01: Local Linux & Network Diagnostics',
    'Practice inspecting listening ports, process trees, and packet headers safely on localhost.',
    '1. Start the local isolated VM.\n2. Run `ss -tulnp` and `ps aux` to map open sockets.\n3. Capture loopback HTTP traffic with `tcpdump -i lo port 8080`.',
    'AUTHORIZED SCOPE: Localhost (127.0.0.1) and private lab VM subnet (192.168.56.0/24) only. Never scan external networks.',
    'Local Ubuntu Lab VM / Docker bridge network',
    'Upload annotated socket inventory and packet capture summary.',
    1
  ),
  (
    '50000000-0000-4000-8000-000000000002',
    '20000000-0000-4000-8000-000000000004',
    'Lab 02: OWASP Juice Shop Access Control Audit',
    'Identify and document broken object-level authorization inside the local OWASP Juice Shop container.',
    '1. Launch OWASP Juice Shop on http://localhost:3000.\n2. Inspect API requests in browser DevTools.\n3. Document how server-side ownership checks prevent horizontal privilege escalation.',
    'AUTHORIZED SCOPE: Local containerized OWASP Juice Shop instance only.',
    'Docker container bkimminich/juice-shop on 127.0.0.1:3000',
    'Submit request/response evidence and a clear server-side authorization fix.',
    1
  ),
  (
    '50000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000005',
    'Lab 03: End-to-End Lab Range Assessment',
    'Perform a full scoped assessment of the three-container internal training range.',
    '1. Verify target IPs match the lab compose file.\n2. Enumerate services and web endpoints.\n3. Document reproducible findings and remediation patches.',
    'AUTHORIZED SCOPE: Isolated 172.28.0.0/24 Docker lab network only.',
    '3-node Docker Compose internal range',
    'Submit complete assessment notes and evidence package for professor review.',
    1
  )
on conflict (id) do nothing;

-- Milestones
insert into public.milestones (id, phase_id, title, criteria)
values
  ('60000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 'Foundations Checkpoint', 'Linux diagnostics and TCP/IP packet trace approved by professor.'),
  ('60000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000002', 'Core Security Checkpoint', 'Cryptography notes and threat model approved.'),
  ('60000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', 'Methodology & Scope Sign-off', 'Rules of Engagement brief approved prior to active lab work.'),
  ('60000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000004', 'Web Security Checkpoint', 'OWASP lab findings and remediation walkthrough approved.'),
  ('60000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000005', 'Practical Lab Range Sign-off', 'Multi-service lab assessment approved.'),
  ('60000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000006', 'Final Capstone Defense', 'Final report, verified skills, and portfolio accepted by Professor George Gabriel Richard Roy.')
on conflict (id) do nothing;
