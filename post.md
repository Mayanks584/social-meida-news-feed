# PulseWire — Verified Nov–Dec 2026 Newsroom Seed Pack

> **Scope:** Ready-to-seed social news dataset covering **November–December 2026** across **8 journalist personas**, **5 editorial categories**, and **all 3 post formats** (`text+image`, `text-only`, `image-only`), with **40 unique posts** and **25 unique Wikimedia Commons media URLs**.  
> **Schema Compatibility:** Aligned with `backend/src/model/user.model.js` (`bio` ≤ 160 chars) and `backend/src/model/post.model.js` (`content` ≤ 280 chars, `media` ≤ 4 unique Wikimedia Commons URLs).

---

## Users

```json
[
  {
    "username": "kiran_tech",
    "name": "Kiran Deshmukh",
    "email": "kiran.deshmukh@pulsewire.news",
    "bio": "AI & frontier compute reporter. Tracking foundation models, silicon supply chains, and agentic security.",
    "avatarUrl": "https://api.dicebear.com/9.x/avataaars/svg?seed=kiran_tech"
  },
  {
    "username": "elena_science",
    "name": "Elena Rostova",
    "email": "elena.rostova@pulsewire.news",
    "bio": "Spaceflight & planetary science correspondent. Covering NASA missions, deep-sky observatories, and orbital policy.",
    "avatarUrl": "https://api.dicebear.com/9.x/avataaars/svg?seed=elena_science"
  },
  {
    "username": "rohan_markets",
    "name": "Rohan Malhotra",
    "email": "rohan.malhotra@pulsewire.news",
    "bio": "Venture capital, AI infrastructure deals, and US-India deep-tech corridors.",
    "avatarUrl": "https://api.dicebear.com/9.x/avataaars/svg?seed=rohan_markets"
  },
  {
    "username": "vikram_sports",
    "name": "Vikram Rathore",
    "email": "vikram.rathore@pulsewire.news",
    "bio": "Cricket, football, tennis & hockey desk. Stadium dispatches and record-book milestones.",
    "avatarUrl": "https://api.dicebear.com/9.x/avataaars/svg?seed=vikram_sports"
  },
  {
    "username": "maya_culture",
    "name": "Maya Krishnan",
    "email": "maya.krishnan@pulsewire.news",
    "bio": "Digital culture, global fandoms, cinema, and South Asian influence in sports & media.",
    "avatarUrl": "https://api.dicebear.com/9.x/avataaars/svg?seed=maya_culture"
  },
  {
    "username": "ananya_policy",
    "name": "Ananya Sengupta",
    "email": "ananya.sengupta@pulsewire.news",
    "bio": "Parliamentary affairs & constitutional law. Reporting from Sansad Bhavan and policy desks.",
    "avatarUrl": "https://api.dicebear.com/9.x/avataaars/svg?seed=ananya_policy"
  },
  {
    "username": "marcus_climate",
    "name": "Marcus Lindqvist",
    "email": "marcus.lindqvist@pulsewire.news",
    "bio": "Climate science, COP summits, and Earth-observation satellites. Data-first environmental reporting.",
    "avatarUrl": "https://api.dicebear.com/9.x/avataaars/svg?seed=marcus_climate"
  },
  {
    "username": "zara_lens",
    "name": "Zara Noor",
    "email": "zara.noor@pulsewire.news",
    "bio": "Documentary photojournalist. Visual dispatches from stadiums, Parliament, data centers, and Earth orbit.",
    "avatarUrl": "https://api.dicebear.com/9.x/avataaars/svg?seed=zara_lens"
  }
]
```

---

## Posts

```json
[
  {
    "id": "post-01",
    "authorUsername": "kiran_tech",
    "category": "Tech & AI",
    "type": "text+image",
    "content": "Google begins rolling out Gemini 4 across Neon, Carbon, and Hydrogen tiers—bringing native multi-step reasoning, ultra-low-latency edge inference, and flagship multimodal throughput to Workspace and Vertex AI.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Servers_in_a_Rack.jpg?width=1200"
    ],
    "tags": ["Gemini4", "GoogleAI", "Tech"]
  },
  {
    "id": "post-02",
    "authorUsername": "kiran_tech",
    "category": "Tech & AI",
    "type": "text-only",
    "content": "Anthropic ships Claude Fable 5.2 alongside a stark post-quantum cryptography warning: autonomous agentic cyber threats are already probing legacy TLS handshakes faster than enterprise patch cycles.",
    "media": [],
    "tags": ["ClaudeFable", "PostQuantum", "CyberSecurity"]
  },
  {
    "id": "post-03",
    "authorUsername": "kiran_tech",
    "category": "Tech & AI",
    "type": "text+image",
    "content": "Nvidia unveils Vera Rubin NVL72 modules engineered for radiation-hardened orbital space computing—days after Jensen Huang is formally reinstated to lead the chipmaker's next AI-factory push.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Datacenter_Rack.jpg?width=1200"
    ],
    "tags": ["Nvidia", "VeraRubin", "SpaceComputing"]
  },
  {
    "id": "post-04",
    "authorUsername": "ananya_policy",
    "category": "Tech & AI",
    "type": "text-only",
    "content": "EU AI Act enforcement enters December 2026 with steep penalties for unlabeled synthetic deepfakes. Meanwhile, OpenAI inks a strategic agreement spanning SpaceX orbital compute and Cursor's AI coding workflow.",
    "media": [],
    "tags": ["EUAIAct", "Deepfakes", "OpenAI"]
  },
  {
    "id": "post-05",
    "authorUsername": "zara_lens",
    "category": "Tech & AI",
    "type": "image-only",
    "content": "",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/AI_Humans_and_Robots.jpg?width=1200"
    ],
    "tags": ["AI", "Robotics", "Photojournalism"]
  },
  {
    "id": "post-06",
    "authorUsername": "marcus_climate",
    "category": "World & Science",
    "type": "text+image",
    "content": "Copernicus November 2026 climate bulletin logs global temperatures ~2.04°C above pre-industrial levels—deepening urgency in the COP31 Antalya aftermath over fossil phase-down timelines and adaptation finance.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Global_Temperature_Anomalies_from_1880_to_2025_(SVS5603_-).png?width=1200"
    ],
    "tags": ["Copernicus", "COP31", "ClimateCrisis"]
  },
  {
    "id": "post-07",
    "authorUsername": "elena_science",
    "category": "World & Science",
    "type": "text+image",
    "content": "NASA's Europa Clipper completes a precision Earth gravity-assist flyby, picking up velocity for its long cruise to Jupiter's ice-crusted ocean moon to hunt for habitable subsurface plumes.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Europa_Clipper.jpg?width=1200"
    ],
    "tags": ["EuropaClipper", "NASA", "Space"]
  },
  {
    "id": "post-08",
    "authorUsername": "marcus_climate",
    "category": "World & Science",
    "type": "text+image",
    "content": "End of an era: NASA formally retires the Terra satellite on Dec 1, 2026 after 27 years of uninterrupted Earth observation—leaving an irreplaceable climate, wildfire, and aerosol archive.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Blue_Marble_2002.png?width=1200"
    ],
    "tags": ["NASATerra", "EarthObservation", "BlueMarble"]
  },
  {
    "id": "post-09",
    "authorUsername": "elena_science",
    "category": "World & Science",
    "type": "text-only",
    "content": "Reflect Orbital's plan for sunlight-reflecting space mirrors ignites fierce astronomy backlash ahead of AGU Dec 2026, where teams also preview the Nancy Grace Roman Space Telescope and peak Geminids.",
    "media": [],
    "tags": ["AGU2026", "RomanTelescope", "Geminids"]
  },
  {
    "id": "post-10",
    "authorUsername": "rohan_markets",
    "category": "Business & Startups",
    "type": "text+image",
    "content": "AI infra valuations hit hyperdrive: Baseten raises $3B at a $30B valuation and Cognition secures $3B at $78B, while Jeff Dean's Discovery Loop closes a record $1.2B seed round for autonomous science.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Datacenter_Server_Racks_(22370909788).jpg?width=1200"
    ],
    "tags": ["Baseten", "Cognition", "DiscoveryLoop"]
  },
  {
    "id": "post-11",
    "authorUsername": "rohan_markets",
    "category": "Business & Startups",
    "type": "text+image",
    "content": "Humanoid robotics funding surges past ~$12B YTD as startups race from factory pilots to home deployment—with Zeroth emerging as a breakout challenger in embodied foundation models.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Server_Rack_(54126210834).jpg?width=1200"
    ],
    "tags": ["HumanoidRobotics", "Zeroth", "Startups"]
  },
  {
    "id": "post-12",
    "authorUsername": "rohan_markets",
    "category": "Business & Startups",
    "type": "text-only",
    "content": "US-India San Francisco Declaration launches the Pax Silica chip pact, while Premji Invest closes $1.5B Fund V and Eternal unveils Ether AI—marking a pivotal week for cross-border deep tech.",
    "media": [],
    "tags": ["PaxSilica", "PremjiInvest", "EtherAI"]
  },
  {
    "id": "post-13",
    "authorUsername": "maya_culture",
    "category": "Sports & Culture",
    "type": "image-only",
    "content": "",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Eden_Gardens_Cricket_Stadium,_Kolkata.jpg?width=1200"
    ],
    "tags": ["EdenGardens", "Kolkata", "CricketCulture"]
  },
  {
    "id": "post-14",
    "authorUsername": "vikram_sports",
    "category": "Sports & Culture",
    "type": "text+image",
    "content": "Pure carnage at the crease: Rishabh Pant breaks the all-time WTC sixes record while 15-year-old prodigy Vaibhav Sooryavanshi detonates an astonishing 204 off just 52 balls.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Wankhede_Stadium_Feb2011.jpg?width=1200"
    ],
    "tags": ["RishabhPant", "VaibhavSooryavanshi", "Cricket"]
  },
  {
    "id": "post-15",
    "authorUsername": "vikram_sports",
    "category": "Sports & Culture",
    "type": "text+image",
    "content": "Captain Cool hangs up the spikes: MS Dhoni announces his IPL playing retirement and steps into the CSK mentor role for the 2027 season, closing an iconic chapter in yellow.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Narendra_Modi_Stadium_view_from_the_gallery.jpg?width=1200"
    ],
    "tags": ["MSDhoni", "CSK", "IPL2027"]
  },
  {
    "id": "post-16",
    "authorUsername": "vikram_sports",
    "category": "Sports & Culture",
    "type": "text-only",
    "content": "Championship week across borders: India lifts its 10th SAFF football crown and Women's Hockey Asian Champions Trophy, Italy seals a 4th straight Davis Cup, and Barcelona monitors Lamine Yamal's injury.",
    "media": [],
    "tags": ["SAFF", "DavisCup", "LamineYamal"]
  },
  {
    "id": "post-17",
    "authorUsername": "maya_culture",
    "category": "Sports & Culture",
    "type": "text-only",
    "content": "\"Going Desi\" is the defining global sports culture trend of 2026—from franchise watch parties to stadium anthems. Meanwhile, Wikipedia's 2026 most-read list is topped by The Odyssey, Spider-Man: Brand New Day, and the FIFA World Cup.",
    "media": [],
    "tags": ["GoingDesi", "Wikipedia2026", "PopCulture"]
  },
  {
    "id": "post-18",
    "authorUsername": "ananya_policy",
    "category": "Parliament Bills & Governance",
    "type": "text+image",
    "content": "India's Parliament wraps a historic 4-day Special Sitting (Nov 30–Dec 3, 2026), passing the Constitution (132nd Amendment) Bill 2026—clearing a 50% Lok Sabha seat expansion and 33% women's reservation.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Glimpses_of_the_new_Parliament_Building,_in_New_Delhi_(2).jpg?width=1200"
    ],
    "tags": ["Sansad", "132ndAmendment", "WomensReservation"]
  },
  {
    "id": "post-19",
    "authorUsername": "ananya_policy",
    "category": "Parliament Bills & Governance",
    "type": "text-only",
    "content": "Alongside the 132nd Amendment, Parliament clears the Delimitation (Second) Bill 2026 and the Union Territories Laws (Amendment) Second Bill 2026—setting the stage for the Winter Session slated Dec 21–30, 2026.",
    "media": [],
    "tags": ["DelimitationBill", "WinterSession2026", "Governance"]
  },
  {
    "id": "post-20",
    "authorUsername": "zara_lens",
    "category": "Parliament Bills & Governance",
    "type": "image-only",
    "content": "",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/SansadBhavan.jpg?width=1200"
    ],
    "tags": ["SansadBhavan", "NewDelhi", "Photojournalism"]
  },
  {
    "id": "post-21",
    "authorUsername": "kiran_tech",
    "category": "Tech & AI",
    "type": "text-only",
    "content": "NSA, CISA, and a joint coalition of Apple, Microsoft, Meta, Google, OpenAI, and Cloudflare issue an urgent advisory telling enterprises to accelerate post-quantum cryptography (PQC) migration across core networks.",
    "media": [],
    "tags": ["PQC", "CISA", "CloudSecurity"]
  },
  {
    "id": "post-22",
    "authorUsername": "maya_culture",
    "category": "Tech & AI",
    "type": "text-only",
    "content": "Apple inks Siri news-licensing deals with BBC, CNN, AP, and The Guardian as default AI assistant features roll out across iOS, Microsoft 365, and Google Workspace.",
    "media": [],
    "tags": ["AppleSiri", "MediaLicensing", "AI"]
  },
  {
    "id": "post-23",
    "authorUsername": "rohan_markets",
    "category": "Tech & AI",
    "type": "text+image",
    "content": "TSMC accelerates 2nm fab expansion with a $22.6B Texas incentive bid alongside its Phoenix buildout, while Japan's Rapidus shifts its mass 2nm production target to 2029.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Silicon_wafer.jpg?width=1200"
    ],
    "tags": ["TSMC", "2nmChips", "Rapidus"]
  },
  {
    "id": "post-24",
    "authorUsername": "kiran_tech",
    "category": "Tech & AI",
    "type": "text-only",
    "content": "Meta prototypes a pebble-shaped \"Muse Charm\" ambient AI hardware wearable, while Nvidia and SpaceX outline \"Kyber Galaxy\"—a 2027 orbital AI supercomputer architecture.",
    "media": [],
    "tags": ["MuseCharm", "KyberGalaxy", "AIHardware"]
  },
  {
    "id": "post-25",
    "authorUsername": "elena_science",
    "category": "World & Science",
    "type": "text+image",
    "content": "JWST NIRSpec confirms the earliest \"Little Red Dot\" CW-LRD-z10 at z~10.36—just 450 million years after the Big Bang—alongside chemically pristine early galaxy LAP1-B.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/James_Webb_Space_Telescope.jpg?width=1200"
    ],
    "tags": ["JWST", "Astrophysics", "LittleRedDots"]
  },
  {
    "id": "post-26",
    "authorUsername": "elena_science",
    "category": "World & Science",
    "type": "text+image",
    "content": "CERN wins the 2026 Breakthrough Prize in Fundamental Physics as physicists prepare for a multi-year collider shutdown to install the High-Luminosity LHC upgrade.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/CERN_LHC_Tunnel1.jpg?width=1200"
    ],
    "tags": ["CERN", "BreakthroughPrize", "HLLHC"]
  },
  {
    "id": "post-27",
    "authorUsername": "elena_science",
    "category": "World & Science",
    "type": "text+image",
    "content": "NASA opens a 500-hour Artemis II citizen-science radio tracking campaign while Artemis III Orion crew checks advance ahead of lunar surface return.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Orion_Spacecraft_ArtemisI_DEC2019_PBS.jpg?width=1200"
    ],
    "tags": ["ArtemisII", "ArtemisIII", "Orion"]
  },
  {
    "id": "post-28",
    "authorUsername": "marcus_climate",
    "category": "World & Science",
    "type": "text-only",
    "content": "ISRO's uncrewed Gaganyaan-1 mission carrying humanoid Vyommitra enters final safety simulations ahead of an early 2027 launch window, as the EU unveils a €150M Fusion Strategy.",
    "media": [],
    "tags": ["Gaganyaan", "Vyommitra", "EUFusion"]
  },
  {
    "id": "post-29",
    "authorUsername": "rohan_markets",
    "category": "Business & Startups",
    "type": "text+image",
    "content": "RBI MPC hikes the repo rate 50 bps to 6.00% on Dec 4, 2026 after inflation hit 6.1%, while raising India's FY27 real GDP growth forecast to 7.5%.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Reserve_Bank_Of_India_-_RBI_Mumbai.jpg?width=1200"
    ],
    "tags": ["RBIMPC", "RepoRate", "IndianEconomy"]
  },
  {
    "id": "post-30",
    "authorUsername": "rohan_markets",
    "category": "Business & Startups",
    "type": "text-only",
    "content": "Flipkart seeks RBI approval to transfer its NBFC license to PhonePe for direct retail lending, as the central bank expands Account Aggregators to joint accounts.",
    "media": [],
    "tags": ["PhonePe", "Flipkart", "FinTech"]
  },
  {
    "id": "post-31",
    "authorUsername": "marcus_climate",
    "category": "Business & Startups",
    "type": "text+image",
    "content": "Clean grid momentum: Acme Solar commissions utility-scale battery storage in Rajasthan while Saatvik Green Energy wins major domestic solar module orders.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Solar_Panels_in_Farm,_India.jpg?width=1200"
    ],
    "tags": ["AcmeSolar", "SaatvikGreen", "CleanEnergy"]
  },
  {
    "id": "post-32",
    "authorUsername": "rohan_markets",
    "category": "Business & Startups",
    "type": "text-only",
    "content": "US November labor report shows an unexpected job dip with unemployment at 4.0% ahead of the holiday retail peak, sparking fresh rate-cut speculation.",
    "media": [],
    "tags": ["USJobs", "Macro", "RetailPeak"]
  },
  {
    "id": "post-33",
    "authorUsername": "vikram_sports",
    "category": "Sports & Culture",
    "type": "text+image",
    "content": "2026 FIDE World Chess Championship in Geneva: challenger Javokhir Sindarov leads defending champ D. Gukesh 5.5–3.5 in the youngest-ever world title match.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/ChessSet.jpg?width=1200"
    ],
    "tags": ["FIDE", "Gukesh", "Sindarov"]
  },
  {
    "id": "post-34",
    "authorUsername": "vikram_sports",
    "category": "Sports & Culture",
    "type": "text+image",
    "content": "2026 Formula 1 season finale at Abu Dhabi's Yas Marina Circuit (Dec 4–6) wraps up the debut campaign of F1's new power-unit and active-aero era.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Yas_Marina_Circuit.png?width=1200"
    ],
    "tags": ["AbuDhabiGP", "F12026", "YasMarina"]
  },
  {
    "id": "post-35",
    "authorUsername": "vikram_sports",
    "category": "Sports & Culture",
    "type": "image-only",
    "content": "",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/NBA_basketball_court_perspective_top_view.webp?width=1200"
    ],
    "tags": ["EmiratesNBACup", "NBA2026", "Basketball"]
  },
  {
    "id": "post-36",
    "authorUsername": "maya_culture",
    "category": "Sports & Culture",
    "type": "text-only",
    "content": "UNESCO's Intangible Cultural Heritage Committee meets in Xiamen (Nov 30–Dec 5, 2026) to evaluate new global inscriptions and safeguard living folk traditions.",
    "media": [],
    "tags": ["UNESCO", "CulturalHeritage", "Xiamen"]
  },
  {
    "id": "post-37",
    "authorUsername": "ananya_policy",
    "category": "Parliament Bills & Governance",
    "type": "text+image",
    "content": "Parliament passes the Bankers' Books Evidence Bill, 2026, granting legal recognition to digital, cloud, and virtual banking records across Indian courts.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Inside_Indian_Parliament.jpg?width=1200"
    ],
    "tags": ["BankersBooksBill", "DigitalEvidence", "Parliament"]
  },
  {
    "id": "post-38",
    "authorUsername": "ananya_policy",
    "category": "Parliament Bills & Governance",
    "type": "text+image",
    "content": "Civil Aviation notifies the Bharatiya Vayuyan Niyam, 2026 airfare rules while the Cabinet clears a ₹5,000 crore ECLGS 5.0 credit line for airlines.",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Air_India_B789.jpg?width=1200"
    ],
    "tags": ["BharatiyaVayuyanNiyam", "Aviation", "ECLGS5"]
  },
  {
    "id": "post-39",
    "authorUsername": "ananya_policy",
    "category": "Parliament Bills & Governance",
    "type": "text-only",
    "content": "IRDAI mandates 4-layer motor insurance transparency rules nationwide as Disaster Management and Waqf digital governance reforms advance in Parliament.",
    "media": [],
    "tags": ["IRDAI", "MotorInsurance", "DigitalGovernance"]
  },
  {
    "id": "post-40",
    "authorUsername": "zara_lens",
    "category": "Parliament Bills & Governance",
    "type": "image-only",
    "content": "",
    "media": [
      "https://commons.wikimedia.org/wiki/Special:FilePath/Vande_Bharat_Express_around_Mumbai.jpg?width=1200"
    ],
    "tags": ["VandeBharat", "IndianRailways", "Photojournalism"]
  }
]
```

---

## Editorial Feed Summary

| Metric | Count |
| --- | --- |
| Total Personas | 8 |
| Total Posts | 40 |
| `text+image` | 20 (`post-01`, `post-03`, `post-06`, `post-07`, `post-08`, `post-10`, `post-11`, `post-14`, `post-15`, `post-18`, `post-23`, `post-25`, `post-26`, `post-27`, `post-29`, `post-31`, `post-33`, `post-34`, `post-37`, `post-38`) |
| `text-only` | 15 (`post-02`, `post-04`, `post-09`, `post-12`, `post-16`, `post-17`, `post-19`, `post-21`, `post-22`, `post-24`, `post-28`, `post-30`, `post-32`, `post-36`, `post-39`) |
| `image-only` | 5 (`post-05` by `@zara_lens`, `post-13` by `@maya_culture`, `post-20` by `@zara_lens`, `post-35` by `@vikram_sports`, `post-40` by `@zara_lens`) |
| Categories Covered | 5 (`Tech & AI`: 9, `World & Science`: 8, `Business & Startups`: 7, `Sports & Culture`: 9, `Parliament Bills & Governance`: 7) |
| Unique Media URLs | 25 (zero duplicates across all 40 posts) |

### Parsing Contract for `backend/seed-posts.js`
1. Extract the first ```` ```json ```` block under `## Users` → JSON array of `{ username, name, email, bio, avatarUrl }`.
2. Extract the first ```` ```json ```` block under `## Posts` → JSON array of `{ id, authorUsername, category, type, content, media, tags }`.
3. Validate `type` against payload:
   - `text+image`: `content.trim().length > 0` and `media.length >= 1`
   - `text-only`: `content.trim().length > 0` and `media.length === 0`
   - `image-only`: `content.trim().length === 0` and `media.length >= 1`
4. Enforce uniqueness across all posts: zero duplicate `id`, zero duplicate non-empty normalized `content`, and zero duplicate `media` URLs.
