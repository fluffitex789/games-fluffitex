export type Locale = 'en' | 'de';

export type TranslationCopy = {
  brand: string;
  nav: {
    games: string;
    about: string;
    settings: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    description: string;
    cta: string;
  };
  gamesSection: {
    heading: string;
    subheading: string;
    available: string;
    comingSoon: string;
    playNow: string;
  };
  footer: {
    tagline: string;
    home: string;
    games: string;
    about: string;
    privacy: string;
    imprint: string;
  };
  settings: {
    title: string;
    description: string;
    themeLabel: string;
    themeLight: string;
    themeDark: string;
    themeSystem: string;
    soundLabel: string;
    soundHint: string;
    motionLabel: string;
    motionHint: string;
    languageLabel: string;
    languageEn: string;
    languageDe: string;
    resetStats: string;
    resetStatsConfirm: string;
    close: string;
    uiKitLabel: string;
    uiKitBaseUi: string;
    uiKitShadcn: string;
    uiKitHint: string;
    uiSwitchedToBase: string;
    uiSwitchedToShadcn: string;
  };
  languageGuess: {
    title: string;
    subtitle: string;
    startPlaying: string;
    poweredBy: string;
    modeSectionLabel: string;
    comingSoonMode: string;
    backToGames: string;
    loadingAudio: string;
    playingAudio: string;
    audioReadyHint: string;
    tapToPlayAudio: string;
    replay: string;
    question: string;
    correctTitle: string;
    wrongTitle: string;
    spokenSentenceLabel: string;
    germanTranslationLabel: string;
    englishTranslationLabel: string;
    languageFactLabel: string;
    playAgain: string;
    pointsLabel: string;
    highScoreLabel: string;
    roundsLabel: string;
    accuracyLabel: string;
    streakLabel: string;
    streakBonusNote: string;
    apiKeyMissingTitle: string;
    apiKeyMissingBody: string;
    apiKeyEnvHint: string;
    audioErrorTitle: string;
    retryAudio: string;
    verifiedLanguagesLabel: string;
    viewLanguagePool: string;
    languagePoolTitle: string;
    languagePoolDesc: string;
    languagePoolPending: string;
  };
  worldPin: {
    title: string;
    subtitle: string;
    poweredBy: string;
    backToGames: string;
    modeLabel: string;
    soloMode: string;
    soloDesc: string;
    streamerMode: string;
    streamerDesc: string;
    startGame: string;
    roundLabel: string;
    scoreLabel: string;
    bestScoreLabel: string;
    resetView: string;
    loadingStreetView: string;
    streetViewErrorTitle: string;
    streetViewErrorBody: string;
    mapsKeyMissingTitle: string;
    mapsKeyMissingBody: string;
    retryRound: string;
    skipRound: string;
    pinSelectorHintStreamer: string;
    pinSelectorHintSolo: string;
    pinLabel: string;
    soloGuessLabel: string;
    lockWinningPin: string;
    lockPinPrefix: string;
    lockSoloGuess: string;
    placePinsFirst: string;
    chatHubTitle: string;
    twitchTab: string;
    twitchNoLoginHint: string;
    youtubeTab: string;
    youtubeSignInHint: string;
    searchTwitchPlaceholder: string;
    searchYouTubePlaceholder: string;
    searchButton: string;
    connectChannelButton: string;
    directConnectLabel: string;
    liveLabel: string;
    offlineLabel: string;
    viewersLabel: string;
    connectedTo: string;
    disconnectChat: string;
    connectingChat: string;
    chatListeningHint: string;
    resetVotes: string;
    votesOpen: string;
    votesPaused: string;
    totalVotesLabel: string;
    leadingLabel: string;
    tieLabel: string;
    noMessagesYet: string;
    noStreamsFound: string;
    signInWithGoogle: string;
    signOut: string;
    signedInAs: string;
    myBroadcastsHeading: string;
    noLiveChatIdHint: string;
    revealActualTitle: string;
    distanceAwayLabel: string;
    pointsEarnedLabel: string;
    winningChatChoiceLabel: string;
    nextRound: string;
    finishMatch: string;
    matchCompleteTitle: string;
    totalMatchScoreLabel: string;
    averageDistanceLabel: string;
    playAgain: string;
    roundBreakdownTitle: string;
  };
  wordle: {
    title: string;
    subtitle: string;
    poweredBy: string;
    backToGames: string;
    modeLabel: string;
    soloMode: string;
    soloDesc: string;
    twitchMode: string;
    twitchDesc: string;
    comingSoonBadge: string;
    wordLanguageLabel: string;
    startGame: string;
    guessesLabel: string;
    streakLabel: string;
    bestLabel: string;
    winRateLabel: string;
    playedLabel: string;
    newWord: string;
    notEnoughLetters: string;
    notInWordList: string;
    victoryTitle: string;
    defeatTitle: string;
    answerWasLabel: string;
    copyResult: string;
    copiedResult: string;
    playAgain: string;
    keyboardEnter: string;
    uiShortcutHint: string;
  };
  pages: {
    backHome: string;
    aboutTitle: string;
    aboutLead: string;
    aboutBody1: string;
    aboutBody2: string;
    aboutPrinciplesTitle: string;
    aboutPrinciples: Array<{ title: string; body: string }>;
    privacyTitle: string;
    privacyLead: string;
    privacySections: Array<{ title: string; body: string }>;
    imprintTitle: string;
    imprintLead: string;
    imprintSections: Array<{ label: string; value: string }>;
  };
};

export const TRANSLATIONS: Record<Locale, TranslationCopy> = {
  en: {
    brand: 'FLUFFITEX GAMES',
    nav: {
      games: 'Games',
      about: 'About',
      settings: 'Settings',
    },
    hero: {
      eyebrow: 'THE INTERNET IS YOUR PLAYGROUND',
      headline: 'Games for curious minds.',
      description:
        'A collection of little games, strange ideas and interesting challenges. Made to make you think.',
      cta: 'Explore Games ↓',
    },
    gamesSection: {
      heading: 'Explore the games.',
      subheading: 'Pick something. Give it a try.',
      available: 'AVAILABLE',
      comingSoon: 'COMING SOON',
      playNow: 'PLAY NOW',
    },
    footer: {
      tagline: 'Made for curious minds.',
      home: 'Home',
      games: 'Games',
      about: 'About',
      privacy: 'Privacy',
      imprint: 'Imprint',
    },
    settings: {
      title: 'Settings',
      description: 'Customize appearance, sound, motion, and site language.',
      themeLabel: 'Appearance',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeSystem: 'System',
      soundLabel: 'Interface sounds',
      soundHint: 'Subtle chimes for answers and buttons.',
      motionLabel: 'Reduce animations',
      motionHint: 'Minimizes transitions and waveform movement.',
      languageLabel: 'Website language',
      languageEn: 'English',
      languageDe: 'Deutsch',
      resetStats: 'Reset local game progress',
      resetStatsConfirm: 'Local progress cleared.',
      close: 'Close',
      uiKitLabel: 'UI Component Kit (Press T)',
      uiKitBaseUi: 'Base UI',
      uiKitShadcn: 'shadcn/ui',
      uiKitHint: 'Switch anytime with key T (Shift+T while typing in Wordle).',
      uiSwitchedToBase: 'UI switched to Base UI (base-ui.com)',
      uiSwitchedToShadcn: 'UI switched to shadcn/ui (ui.shadcn.com)',
    },
    languageGuess: {
      title: 'LANGUAGE GUESS',
      subtitle: 'One sentence. One language. Can you recognize it?',
      startPlaying: 'Start Playing',
      poweredBy: 'Powered by ElevenLabs',
      modeSectionLabel: 'Game Mode',
      comingSoonMode: 'Planned',
      backToGames: 'Back to Games',
      loadingAudio: 'Synthesizing voice sample…',
      playingAudio: 'Listening to sample…',
      audioReadyHint: 'Listen carefully to the rhythm, vowels, and cadence.',
      tapToPlayAudio: 'Play Audio',
      replay: 'Replay',
      question: 'Which language was that?',
      correctTitle: 'Correct! 🎉',
      wrongTitle: 'Not quite!',
      spokenSentenceLabel: 'Spoken sentence',
      germanTranslationLabel: 'German translation',
      englishTranslationLabel: 'English translation',
      languageFactLabel: 'Language note',
      playAgain: 'Play Again',
      pointsLabel: 'Score',
      highScoreLabel: 'Best',
      roundsLabel: 'Rounds',
      accuracyLabel: 'Accuracy',
      streakLabel: 'Streak',
      streakBonusNote: '+50 streak bonus!',
      apiKeyMissingTitle: 'ElevenLabs API key required',
      apiKeyMissingBody:
        'Language Guess generates real spoken sentences via the ElevenLabs Text-to-Speech API. Add your server-side API key to start playing.',
      apiKeyEnvHint: 'Configure ELEVENLABS_API_KEY in your server environment or Secrets panel, then retry.',
      audioErrorTitle: 'Could not generate speech audio',
      retryAudio: 'Try Again',
      verifiedLanguagesLabel: 'verified playable languages',
      viewLanguagePool: 'Supported pool',
      languagePoolTitle: 'Verified Language Pool',
      languagePoolDesc:
        'Only languages verified against your active ElevenLabs models are playable in rounds.',
      languagePoolPending:
        'Connect an ElevenLabs API key on the server to verify which languages from the 34-language catalog are active on your account.',
    },
    worldPin: {
      title: 'WORLD PIN',
      subtitle: 'Real Street View streets. Solo exploration—or 3 pins voted live by your chat.',
      poweredBy: 'Powered by Google Maps',
      backToGames: 'Back to Games',
      modeLabel: 'Play Mode',
      soloMode: 'Solo Mode',
      soloDesc: 'Explore the panorama and place your single best pin on the world map.',
      streamerMode: 'Streamer + Chat (1 / 2 / 3)',
      streamerDesc: 'Set 3 candidate pins (1, 2, 3) on the map and let Twitch or YouTube chat vote live.',
      startGame: 'Start Playing',
      roundLabel: 'Round',
      scoreLabel: 'Score',
      bestScoreLabel: 'Best Match',
      resetView: 'Reset View',
      loadingStreetView: 'Finding nearest Street View panorama…',
      streetViewErrorTitle: 'Street View unavailable for this spot',
      streetViewErrorBody: 'No panorama could be loaded at this coordinate.',
      mapsKeyMissingTitle: 'Google Maps API key required',
      mapsKeyMissingBody: 'World Pin uses Google Street View and Google Maps. Enable Google Maps setup to play.',
      retryRound: 'Retry Spot',
      skipRound: 'New Spot',
      pinSelectorHintStreamer: 'Select slot 1, 2, or 3, then click anywhere on the map to place candidate pins.',
      pinSelectorHintSolo: 'Click anywhere on the map to place your guess pin.',
      pinLabel: 'Pin',
      soloGuessLabel: 'Guess',
      lockWinningPin: 'Lock Chat Winner',
      lockPinPrefix: 'Lock Pin',
      lockSoloGuess: 'Lock In Guess',
      placePinsFirst: 'Place at least Pin 1 on the map to lock in.',
      chatHubTitle: 'Live Stream Chat',
      twitchTab: 'Twitch (No Login)',
      twitchNoLoginHint: 'Search your Twitch stream below and connect instantly—no login required.',
      youtubeTab: 'YouTube (Sign In)',
      youtubeSignInHint: 'Sign in with Google to find your YouTube stream and read live chat votes.',
      searchTwitchPlaceholder: 'Search stream or channel name…',
      searchYouTubePlaceholder: 'Search live stream or paste YouTube URL…',
      searchButton: 'Search',
      connectChannelButton: 'Connect Chat',
      directConnectLabel: 'Connect directly to',
      liveLabel: 'LIVE',
      offlineLabel: 'OFFLINE',
      viewersLabel: 'viewers',
      connectedTo: 'Reading chat from',
      disconnectChat: 'Disconnect',
      connectingChat: 'Connecting to chat…',
      chatListeningHint: 'Chatters vote by typing 1, 2, or 3 in chat.',
      resetVotes: 'Reset Votes',
      votesOpen: 'Voting Open',
      votesPaused: 'Voting Paused',
      totalVotesLabel: 'Votes',
      leadingLabel: 'Leading',
      tieLabel: 'Tie',
      noMessagesYet: 'Waiting for chat messages (1, 2, or 3)…',
      noStreamsFound: 'No matching streams found. Try another search or paste a direct channel/URL.',
      signInWithGoogle: 'Sign in with Google',
      signOut: 'Sign out',
      signedInAs: 'Signed in as',
      myBroadcastsHeading: 'Your YouTube streams & search results',
      noLiveChatIdHint: 'No active live chat on this video',
      revealActualTitle: 'Actual Location',
      distanceAwayLabel: 'Distance',
      pointsEarnedLabel: 'Round Score',
      winningChatChoiceLabel: 'Chat Pick',
      nextRound: 'Next Round',
      finishMatch: 'View Match Summary',
      matchCompleteTitle: 'Match Complete',
      totalMatchScoreLabel: 'Final Score',
      averageDistanceLabel: 'Avg. Distance',
      playAgain: 'Play Again',
      roundBreakdownTitle: 'Round Breakdown',
    },
    wordle: {
      title: 'WORDLE',
      subtitle: 'Six tries to crack a secret 5-letter word. Play solo now—Twitch Chat mode coming soon.',
      poweredBy: '5-Letter Word Puzzle',
      backToGames: 'Back to Games',
      modeLabel: 'Play Mode',
      soloMode: 'Solo Mode',
      soloDesc: 'Guess the hidden 5-letter word in six tries using color feedback.',
      twitchMode: 'Twitch Chat Mode',
      twitchDesc: 'Let your Twitch viewers propose and vote on guesses live in chat.',
      comingSoonBadge: 'COMING SOON',
      wordLanguageLabel: 'Word Dictionary',
      startGame: 'Start Playing',
      guessesLabel: 'Guesses',
      streakLabel: 'Streak',
      bestLabel: 'Best',
      winRateLabel: 'Win %',
      playedLabel: 'Played',
      newWord: 'New Word',
      notEnoughLetters: 'Not enough letters',
      notInWordList: 'Not in word list',
      victoryTitle: 'Solved!',
      defeatTitle: 'Out of tries',
      answerWasLabel: 'Secret word',
      copyResult: 'Copy Result',
      copiedResult: 'Copied!',
      playAgain: 'Play Again',
      keyboardEnter: 'ENTER',
      uiShortcutHint: 'Shift + T switches UI while typing',
    },
    pages: {
      backHome: '← Back to Games',
      aboutTitle: 'About FLUFFITEX GAMES',
      aboutLead:
        'An independent corner of the internet for small, thoughtful browser experiments.',
      aboutBody1:
        'FLUFFITEX GAMES starts from a simple premise: the web is at its best when it invites curiosity without asking for an account, a subscription, or twenty minutes of tutorial.',
      aboutBody2:
        'Each experiment focuses on one sharp question—starting with how well your ear recognizes the melody of human languages around the world.',
      aboutPrinciplesTitle: 'How these games are built',
      aboutPrinciples: [
        {
          title: 'Zero accounts required',
          body: 'Your high scores, streaks, and preferences stay right in your browser via LocalStorage.',
        },
        {
          title: 'Real voice synthesis',
          body: 'Language Guess synthesizes authentic everyday sentences through server-side ElevenLabs speech models with smart caching.',
        },
        {
          title: 'Built to grow',
          body: 'More playful listening and word challenges are on the bench—each designed to stand on its own.',
        },
      ],
      privacyTitle: 'Privacy',
      privacyLead: 'No tracking pixels, no user accounts, and no personal profiles.',
      privacySections: [
        {
          title: 'Local browser storage',
          body: 'FLUFFITEX GAMES stores your theme, sound preferences, interface language, and Language Guess score statistics locally in your browser via LocalStorage. You can reset your game progress at any time in Settings.',
        },
        {
          title: 'Audio synthesis requests',
          body: 'When playing Language Guess, the server requests spoken MP3 audio from the ElevenLabs API using a server-side key and caches generated sentences to minimize external calls. No personal user data is sent with synthesis requests.',
        },
        {
          title: 'Google Maps & YouTube integration',
          body: 'World Pin uses Google Maps Platform and Street View (subject to the Google Maps/Google Earth Additional Terms of Service and Google Privacy Policy). Optional YouTube sign-in reads live chat messages only with your explicit permission and stores tokens exclusively in active page memory.',
        },
        {
          title: 'Cookies & analytics',
          body: 'This platform does not set advertising cookies or third-party behavioral tracking scripts.',
        },
      ],
      imprintTitle: 'Imprint',
      imprintLead: 'Project information & editorial responsibility.',
      imprintSections: [
        { label: 'Project', value: 'FLUFFITEX GAMES — Independent Web Game Collection' },
        { label: 'Contact', value: 'hello@fluffitex.games' },
        { label: 'Hosting & Architecture', value: 'Browser-first web platform with server-side TTS proxy' },
        { label: 'Speech Technology', value: 'Multilingual Text-to-Speech powered by ElevenLabs' },
      ],
    },
  },
  de: {
    brand: 'FLUFFITEX GAMES',
    nav: {
      games: 'Spiele',
      about: 'Über',
      settings: 'Einstellungen',
    },
    hero: {
      eyebrow: 'THE INTERNET IS YOUR PLAYGROUND',
      headline: 'Games for curious minds.',
      description:
        'Eine Sammlung kleiner Spiele, ungewöhnlicher Ideen und spannender Herausforderungen. Gemacht zum Nachdenken.',
      cta: 'Spiele entdecken ↓',
    },
    gamesSection: {
      heading: 'Explore the games.',
      subheading: 'Such dir etwas aus und probiere es einfach aus.',
      available: 'VERFÜGBAR',
      comingSoon: 'BALD VERFÜGBAR',
      playNow: 'JETZT SPIELEN',
    },
    footer: {
      tagline: 'Made for curious minds.',
      home: 'Start',
      games: 'Spiele',
      about: 'Über',
      privacy: 'Datenschutz',
      imprint: 'Impressum',
    },
    settings: {
      title: 'Einstellungen',
      description: 'Passe Darstellung, Sound, Animationen und Sprache der Website an.',
      themeLabel: 'Erscheinungsbild',
      themeLight: 'Hell',
      themeDark: 'Dunkel',
      themeSystem: 'System',
      soundLabel: 'UI-Sounds',
      soundHint: 'Dezente Klänge bei Antworten und Klicks.',
      motionLabel: 'Animationen reduzieren',
      motionHint: 'Minimiert Übergänge und Wellen-Bewegungen.',
      languageLabel: 'Sprache der Website',
      languageEn: 'English',
      languageDe: 'Deutsch',
      resetStats: 'Lokalen Spielstand zurücksetzen',
      resetStatsConfirm: 'Lokaler Spielstand gelöscht.',
      close: 'Schließen',
      uiKitLabel: 'UI-Komponenten (Taste T)',
      uiKitBaseUi: 'Base UI',
      uiKitShadcn: 'shadcn/ui',
      uiKitHint: 'Jederzeit mit Taste T wechseln (während Wordle-Eingabe: Shift+T).',
      uiSwitchedToBase: 'UI gewechselt auf Base UI (base-ui.com)',
      uiSwitchedToShadcn: 'UI gewechselt auf shadcn/ui (ui.shadcn.com)',
    },
    languageGuess: {
      title: 'LANGUAGE GUESS',
      subtitle: 'One sentence. One language. Can you recognize it?',
      startPlaying: 'Start Playing',
      poweredBy: 'Powered by ElevenLabs',
      modeSectionLabel: 'Spielmodus',
      comingSoonMode: 'Geplant',
      backToGames: 'Zurück zu den Spielen',
      loadingAudio: 'Sprachausgabe wird erzeugt…',
      playingAudio: 'Hörbeispiel läuft…',
      audioReadyHint: 'Achte auf Sprachmelodie, Vokale und Rhythmus.',
      tapToPlayAudio: 'Audio abspielen',
      replay: 'Nochmal hören',
      question: 'Which language was that?',
      correctTitle: 'Richtig! 🎉',
      wrongTitle: 'Knapp daneben!',
      spokenSentenceLabel: 'Gesprochener Satz',
      germanTranslationLabel: 'Deutsche Übersetzung',
      englishTranslationLabel: 'Englische Übersetzung',
      languageFactLabel: 'Wissenswertes zur Sprache',
      playAgain: 'Noch eine Runde',
      pointsLabel: 'Punkte',
      highScoreLabel: 'Highscore',
      roundsLabel: 'Runden',
      accuracyLabel: 'Trefferquote',
      streakLabel: 'Serie',
      streakBonusNote: '+50 Serienbonus!',
      apiKeyMissingTitle: 'ElevenLabs API-Key erforderlich',
      apiKeyMissingBody:
        'Language Guess erzeugt echte gesprochene Sätze über die ElevenLabs Text-to-Speech API. Hinterlege deinen serverseitigen API-Schlüssel, um zu spielen.',
      apiKeyEnvHint: 'Setze ELEVENLABS_API_KEY in der Server-Umgebung (Secrets) und versuche es erneut.',
      audioErrorTitle: 'Sprachausgabe konnte nicht geladen werden',
      retryAudio: 'Erneut versuchen',
      verifiedLanguagesLabel: 'geprüfte Sprachen spielbar',
      viewLanguagePool: 'Sprachpool',
      languagePoolTitle: 'Verifizierter Sprachpool',
      languagePoolDesc:
        'Nur Sprachen, deren Unterstützung durch deine aktiven ElevenLabs-Modelle bestätigt wurde, erscheinen im Spiel.',
      languagePoolPending:
        'Hinterlege einen ElevenLabs API-Key auf dem Server, um zu prüfen, welche der 34 hinterlegten Sprachen aktiv unterstützt werden.',
    },
    worldPin: {
      title: 'WORLD PIN',
      subtitle: 'Echte Street-View-Straßen. Alleine raten – oder 3 Pins setzen und den Chat mit 1, 2, 3 abstimmen lassen.',
      poweredBy: 'Powered by Google Maps',
      backToGames: 'Zurück zu den Spielen',
      modeLabel: 'Spielmodus',
      soloMode: 'Solo-Modus',
      soloDesc: 'Erkunde die Umgebung und platziere deinen einen besten Tipp auf der Weltkarte.',
      streamerMode: 'Streamer + Chat (1 / 2 / 3)',
      streamerDesc: 'Setze 3 Vermutungen (1, 2, 3) auf der Karte und lass deinen Twitch- oder YouTube-Chat live mitraten.',
      startGame: 'Spiel starten',
      roundLabel: 'Runde',
      scoreLabel: 'Punkte',
      bestScoreLabel: 'Rekord',
      resetView: 'Ansicht zurücksetzen',
      loadingStreetView: 'Suche nächstes Street-View-Panorama…',
      streetViewErrorTitle: 'Street View an diesem Ort nicht verfügbar',
      streetViewErrorBody: 'Für diese Koordinate konnte kein Panorama geladen werden.',
      mapsKeyMissingTitle: 'Google Maps API-Key erforderlich',
      mapsKeyMissingBody: 'World Pin nutzt Google Street View und Google Maps. Aktiviere Google Maps, um zu spielen.',
      retryRound: 'Erneut laden',
      skipRound: 'Neuer Ort',
      pinSelectorHintStreamer: 'Wähle Pin 1, 2 oder 3 und klicke auf die Karte, um Vermutungen für den Chat zu setzen.',
      pinSelectorHintSolo: 'Klicke auf die Weltkarte, um deinen Tipp zu setzen.',
      pinLabel: 'Pin',
      soloGuessLabel: 'Tipp',
      lockWinningPin: 'Chat-Sieger einloggen',
      lockPinPrefix: 'Pin einloggen',
      lockSoloGuess: 'Tipp bestätigen',
      placePinsFirst: 'Platziere mindestens Pin 1 auf der Karte.',
      chatHubTitle: 'Livestream-Chat',
      twitchTab: 'Twitch (Ohne Login)',
      twitchNoLoginHint: 'Suche deinen Twitch-Stream in der Leiste – keine Anmeldung nötig, der Chat wird automatisch analysiert.',
      youtubeTab: 'YouTube (Anmelden)',
      youtubeSignInHint: 'Melde dich mit Google an, um deinen YouTube-Stream zu wählen und den Live-Chat auszuwerten.',
      searchTwitchPlaceholder: 'Stream oder Kanalnamen suchen…',
      searchYouTubePlaceholder: 'Livestream suchen oder YouTube-Link einfügen…',
      searchButton: 'Suchen',
      connectChannelButton: 'Chat verbinden',
      directConnectLabel: 'Direkt verbinden mit',
      liveLabel: 'LIVE',
      offlineLabel: 'OFFLINE',
      viewersLabel: 'Zuschauer',
      connectedTo: 'Analysiert Chat von',
      disconnectChat: 'Trennen',
      connectingChat: 'Verbinde mit Chat…',
      chatListeningHint: 'Der Chat stimmt ab, indem Zuschauer 1, 2 oder 3 schreiben.',
      resetVotes: 'Stimmen leeren',
      votesOpen: 'Voting aktiv',
      votesPaused: 'Voting pausiert',
      totalVotesLabel: 'Stimmen',
      leadingLabel: 'Führt',
      tieLabel: 'Gleichstand',
      noMessagesYet: 'Warte auf Chat-Nachrichten (1, 2 oder 3)…',
      noStreamsFound: 'Keine passenden Streams gefunden. Versuche einen anderen Suchbegriff oder direkten Kanalnamen.',
      signInWithGoogle: 'Sign in with Google',
      signOut: 'Abmelden',
      signedInAs: 'Angemeldet als',
      myBroadcastsHeading: 'Deine YouTube-Streams & Suchergebnisse',
      noLiveChatIdHint: 'Kein aktiver Live-Chat für dieses Video',
      revealActualTitle: 'Tatsächlicher Ort',
      distanceAwayLabel: 'Entfernung',
      pointsEarnedLabel: 'Rundenpunkte',
      winningChatChoiceLabel: 'Chat-Wahl',
      nextRound: 'Nächste Runde',
      finishMatch: 'Auswertung ansehen',
      matchCompleteTitle: 'Match abgeschlossen',
      totalMatchScoreLabel: 'Gesamtpunkte',
      averageDistanceLabel: 'Ø Entfernung',
      playAgain: 'Nochmal spielen',
      roundBreakdownTitle: 'Rundenübersicht',
    },
    wordle: {
      title: 'WORDLE',
      subtitle: 'Sechs Versuche für ein geheimes 5-Buchstaben-Wort. Jetzt Solo spielen – Twitch Chat folgt bald.',
      poweredBy: '5-Buchstaben-Wortspiel',
      backToGames: 'Zurück zu den Spielen',
      modeLabel: 'Spielmodus',
      soloMode: 'Solo-Modus',
      soloDesc: 'Errate das geheime 5-Buchstaben-Wort in sechs Versuchen anhand der Farbfelder.',
      twitchMode: 'Twitch-Chat-Modus',
      twitchDesc: 'Lass deinen Twitch-Chat bald gemeinsam Wörter vorschlagen und abstimmen.',
      comingSoonBadge: 'BALD VERFÜGBAR',
      wordLanguageLabel: 'Wörterbuch',
      startGame: 'Spiel starten',
      guessesLabel: 'Versuche',
      streakLabel: 'Serie',
      bestLabel: 'Rekord',
      winRateLabel: 'Quote',
      playedLabel: 'Gespielt',
      newWord: 'Neues Wort',
      notEnoughLetters: 'Zu wenig Buchstaben',
      notInWordList: 'Nicht in der Wortliste',
      victoryTitle: 'Gelöst!',
      defeatTitle: 'Leider nicht geschafft',
      answerWasLabel: 'Gesuchtes Wort',
      copyResult: 'Ergebnis kopieren',
      copiedResult: 'Kopiert!',
      playAgain: 'Neues Spiel',
      keyboardEnter: 'ENTER',
      uiShortcutHint: 'Shift + T wechselt das UI beim Tippen',
    },
    pages: {
      backHome: '← Zurück zu den Spielen',
      aboutTitle: 'Über FLUFFITEX GAMES',
      aboutLead:
        'Ein unabhängiger Ort im Netz für kleine, kluge Browser-Experimente.',
      aboutBody1:
        'FLUFFITEX GAMES folgt einer einfachen Idee: Das Internet macht am meisten Spaß, wenn man neugierig ausprobieren kann – ohne Account, ohne Abo und ohne lange Erklärungen.',
      aboutBody2:
        'Jedes Spiel widmet sich einer einzigen Frage – angefangen damit, wie gut unser Gehör die Melodien fremder Sprachen erkennt.',
      aboutPrinciplesTitle: 'Woran wir uns orientieren',
      aboutPrinciples: [
        {
          title: 'Ohne Account spielbar',
          body: 'Highscores, Serien und Einstellungen werden direkt lokal im Browser über LocalStorage gespeichert.',
        },
        {
          title: 'Echte Sprachsynthese',
          body: 'Language Guess nutzt serverseitig ElevenLabs-Modelle mit intelligentem Audio-Caching für natürliche Alltagssätze.',
        },
        {
          title: 'Erweiterbar gedacht',
          body: 'Weitere Hör- und Wortspiele sind bereits in Vorbereitung und lassen sich nahtlos ergänzen.',
        },
      ],
      privacyTitle: 'Datenschutz',
      privacyLead: 'Keine Tracking-Pixel, keine Benutzerkonten, keine Profile.',
      privacySections: [
        {
          title: 'Lokale Speicherung im Browser',
          body: 'FLUFFITEX GAMES speichert Design-Modus, Sound-Einstellungen, gewählte Sprache sowie deine Spielstatistik ausschließlich lokal über LocalStorage. Du kannst den Spielstand jederzeit in den Einstellungen löschen.',
        },
        {
          title: 'Sprachsynthese über den Server',
          body: 'Beim Spielen von Language Guess ruft das Backend MP3-Audio über die ElevenLabs API mit serverseitigem API-Schlüssel ab und legt erzeugte Sätze im Cache ab. Es werden keine personenbezogenen Daten übermittelt.',
        },
        {
          title: 'Google Maps & YouTube-Integration',
          body: 'World Pin nutzt Google Maps Platform und Street View (es gelten die zusätzlichen Nutzungsbedingungen für Google Maps/Google Earth sowie die Google-Datenschutzerklärung). Die optionale YouTube-Anmeldung liest Live-Chat-Nachrichten nur mit ausdrücklicher Zustimmung und hält Tokens ausschließlich im Arbeitsspeicher.',
        },
        {
          title: 'Cookies & Analyse',
          body: 'Diese Website verwendet weder Werbe-Cookies noch Drittanbieter-Tracking.',
        },
      ],
      imprintTitle: 'Impressum',
      imprintLead: 'Angaben zum Projekt & Kontakt.',
      imprintSections: [
        { label: 'Projekt', value: 'FLUFFITEX GAMES — Unabhängige Browsergame-Sammlung' },
        { label: 'Kontakt', value: 'hello@fluffitex.games' },
        { label: 'Technik', value: 'Moderne Web-App mit serverseitigem TTS-Proxy' },
        { label: 'Sprachausgabe', value: 'Mehrsprachige Sprachsynthese via ElevenLabs API' },
      ],
    },
  },
};
