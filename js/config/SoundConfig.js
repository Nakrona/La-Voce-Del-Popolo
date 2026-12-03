"use strict";

/**
 * Centralized audio configuration and folder manifest.
 * Replace any file inside `assets/audio/` with the same filename (or update `file` here)
 * to swap BGM, ambient crowd audio, or sound effects without changing engine code (OCP).
 */
const AUDIO_BASE_FOLDER = "assets/audio/";

const SOUND_IDS = Object.freeze({
    BGM_MENU: "BGM_MENU",
    BGM_BATTLE: "BGM_BATTLE",
    BGM_BATTLE_2: "BGM_BATTLE_2",
    AMB_CROWD: "AMB_CROWD",
    SFX_UI_CLICK: "SFX_UI_CLICK",
    SFX_SPAWN: "SFX_SPAWN",
    SFX_ORATOR: "SFX_ORATOR",
    SFX_HIT_MELEE: "SFX_HIT_MELEE",
    SFX_THROW: "SFX_THROW",
    SFX_TEARGAS: "SFX_TEARGAS",
    SFX_WATER_CANNON: "SFX_WATER_CANNON",
    SFX_BARRACUDA: "SFX_BARRACUDA",
    SFX_PETASAN: "SFX_PETASAN",
    SFX_VICTORY: "SFX_VICTORY",
    SFX_GAMEOVER: "SFX_GAMEOVER",
    SFX_SHOP_BUY: "SFX_SHOP_BUY",
    SFX_SHOP_EQUIP: "SFX_SHOP_EQUIP",
    SFX_SHOP_UNEQUIP: "SFX_SHOP_UNEQUIP",
    SFX_SHOP_ERROR: "SFX_SHOP_ERROR",
    SFX_HEAL: "SFX_HEAL",
    SFX_BUFF_DRUM: "SFX_BUFF_DRUM",
    SFX_BUFF_RADIO: "SFX_BUFF_RADIO",
    SFX_SONIC: "SFX_SONIC",
    SFX_EGG_SPLASH: "SFX_EGG_SPLASH",
    SFX_CAMERA_FLASH: "SFX_CAMERA_FLASH",
    SFX_GUNSHOT: "SFX_GUNSHOT",
    SFX_CANNON: "SFX_CANNON",
    SFX_SKILL_ACTIVATE: "SFX_SKILL_ACTIVATE",
    SFX_BASE_HIT: "SFX_BASE_HIT",
    SFX_PAUSE: "SFX_PAUSE"
});

const SOUND_MANIFEST = Object.freeze({
    [SOUND_IDS.BGM_MENU]: {
        id: SOUND_IDS.BGM_MENU,
        label: "BGM Menu Utama",
        category: "BGM",
        file: "bgm_menu.mp3",
        aliases: ["bgm_menu", "menu", "title"],
        volume: 0.35,
        loop: true,
        minIntervalMs: 0
    },
    [SOUND_IDS.BGM_BATTLE]: {
        id: SOUND_IDS.BGM_BATTLE,
        label: "BGM Pertempuran 1",
        category: "BGM",
        file: "bgm_battle.mp3",
        aliases: ["bgm_battle", "battle", "combat"],
        volume: 0.70,
        loop: false,
        minIntervalMs: 0
    },
    [SOUND_IDS.BGM_BATTLE_2]: {
        id: SOUND_IDS.BGM_BATTLE_2,
        label: "BGM Pertempuran 2",
        category: "BGM",
        file: "bgm_battle2.mp3",
        aliases: ["bgm_battle2", "battle2"],
        volume: 0.70,
        loop: false,
        minIntervalMs: 0
    },
    [SOUND_IDS.AMB_CROWD]: {
        id: SOUND_IDS.AMB_CROWD,
        label: "Ambient Sorakan Massa",
        category: "AMBIENT",
        file: "amb_crowd.wav",
        aliases: ["amb_crowd", "crowd", "sorakan", "cheer"],
        volume: 0.25,
        loop: true,
        minIntervalMs: 0
    },
    [SOUND_IDS.SFX_UI_CLICK]: {
        id: SOUND_IDS.SFX_UI_CLICK,
        label: "SFX Klik Tombol UI",
        category: "SFX",
        file: "sfx_ui_click.wav",
        aliases: ["sfx_ui_click", "click", "ui"],
        volume: 0.45,
        loop: false,
        minIntervalMs: 40
    },
    [SOUND_IDS.SFX_SPAWN]: {
        id: SOUND_IDS.SFX_SPAWN,
        label: "SFX Spawn Unit Pendemo",
        category: "SFX",
        file: "sfx_spawn.wav",
        aliases: ["sfx_spawn", "spawn", "whistle"],
        volume: 0.5,
        loop: false,
        minIntervalMs: 70
    },
    [SOUND_IDS.SFX_ORATOR]: {
        id: SOUND_IDS.SFX_ORATOR,
        label: "SFX Orasi Panggung",
        category: "SFX",
        file: "sfx_orator.wav",
        aliases: ["sfx_orator", "orator", "megaphone"],
        volume: 0.55,
        loop: false,
        minIntervalMs: 300
    },
    [SOUND_IDS.SFX_HIT_MELEE]: {
        id: SOUND_IDS.SFX_HIT_MELEE,
        label: "SFX Benturan Tameng / Pukulan",
        category: "SFX",
        file: "sfx_hit_melee.wav",
        aliases: ["sfx_hit_melee", "hit", "punch", "impact", "shield"],
        volume: 0.4,
        loop: false,
        minIntervalMs: 85
    },
    [SOUND_IDS.SFX_THROW]: {
        id: SOUND_IDS.SFX_THROW,
        label: "SFX Lemparan Kerikil",
        category: "SFX",
        file: "sfx_throw.wav",
        aliases: ["sfx_throw", "throw", "whoosh"],
        volume: 0.35,
        loop: false,
        minIntervalMs: 90
    },
    [SOUND_IDS.SFX_TEARGAS]: {
        id: SOUND_IDS.SFX_TEARGAS,
        label: "SFX Ledakan Gas Air Mata",
        category: "SFX",
        file: "sfx_teargas.wav",
        aliases: ["sfx_teargas", "teargas", "gas", "hiss"],
        volume: 0.55,
        loop: false,
        minIntervalMs: 140
    },
    [SOUND_IDS.SFX_WATER_CANNON]: {
        id: SOUND_IDS.SFX_WATER_CANNON,
        label: "SFX Semburan Water Cannon",
        category: "SFX",
        file: "sfx_water_cannon.wav",
        aliases: ["sfx_water_cannon", "water", "splash", "cannon"],
        volume: 0.5,
        loop: false,
        minIntervalMs: 150
    },
    [SOUND_IDS.SFX_BARRACUDA]: {
        id: SOUND_IDS.SFX_BARRACUDA,
        label: "SFX Sirine Boss Barracuda",
        category: "SFX",
        file: "sfx_barracuda.wav",
        aliases: ["sfx_barracuda", "barracuda", "siren", "boss"],
        volume: 0.65,
        loop: false,
        minIntervalMs: 500
    },
    [SOUND_IDS.SFX_PETASAN]: {
        id: SOUND_IDS.SFX_PETASAN,
        label: "SFX Hujan Petasan & Botol",
        category: "SFX",
        file: "sfx_petasan.wav",
        aliases: ["sfx_petasan", "petasan", "explosion", "firework"],
        volume: 0.55,
        loop: false,
        minIntervalMs: 95
    },
    [SOUND_IDS.SFX_VICTORY]: {
        id: SOUND_IDS.SFX_VICTORY,
        label: "Jingle Victory",
        category: "SFX",
        file: "sfx_victory.wav",
        aliases: ["sfx_victory", "victory", "win"],
        volume: 0.6,
        loop: false,
        minIntervalMs: 200
    },
    [SOUND_IDS.SFX_GAMEOVER]: {
        id: SOUND_IDS.SFX_GAMEOVER,
        label: "Jingle Game Over",
        category: "SFX",
        file: "sfx_gameover.wav",
        aliases: ["sfx_gameover", "gameover", "lose", "defeat"],
        volume: 0.6,
        loop: false,
        minIntervalMs: 200
    },
    [SOUND_IDS.SFX_SHOP_BUY]: {
        id: SOUND_IDS.SFX_SHOP_BUY,
        label: "SFX Beli Unit Shop",
        category: "SFX",
        file: "sfx_shop_buy.wav",
        aliases: ["sfx_shop_buy", "buy", "coin", "purchase"],
        volume: 0.6,
        loop: false,
        minIntervalMs: 80
    },
    [SOUND_IDS.SFX_SHOP_EQUIP]: {
        id: SOUND_IDS.SFX_SHOP_EQUIP,
        label: "SFX Pasang Unit ke Slot",
        category: "SFX",
        file: "sfx_shop_equip.wav",
        aliases: ["sfx_shop_equip", "equip"],
        volume: 0.55,
        loop: false,
        minIntervalMs: 60
    },
    [SOUND_IDS.SFX_SHOP_UNEQUIP]: {
        id: SOUND_IDS.SFX_SHOP_UNEQUIP,
        label: "SFX Lepas Unit dari Slot",
        category: "SFX",
        file: "sfx_shop_unequip.wav",
        aliases: ["sfx_shop_unequip", "unequip"],
        volume: 0.5,
        loop: false,
        minIntervalMs: 60
    },
    [SOUND_IDS.SFX_SHOP_ERROR]: {
        id: SOUND_IDS.SFX_SHOP_ERROR,
        label: "SFX Peringatan Shop / Slot Penuh",
        category: "SFX",
        file: "sfx_shop_error.wav",
        aliases: ["sfx_shop_error", "error", "buzz"],
        volume: 0.5,
        loop: false,
        minIntervalMs: 120
    },
    [SOUND_IDS.SFX_HEAL]: {
        id: SOUND_IDS.SFX_HEAL,
        label: "SFX Penyembuhan Tim Medis",
        category: "SFX",
        file: "sfx_heal.wav",
        aliases: ["sfx_heal", "heal", "medic"],
        volume: 0.5,
        loop: false,
        minIntervalMs: 220
    },
    [SOUND_IDS.SFX_BUFF_DRUM]: {
        id: SOUND_IDS.SFX_BUFF_DRUM,
        label: "SFX Genderang Dirigen Perkusi",
        category: "SFX",
        file: "sfx_buff_drum.wav",
        aliases: ["sfx_buff_drum", "drum", "percussion"],
        volume: 0.65,
        loop: false,
        minIntervalMs: 300
    },
    [SOUND_IDS.SFX_BUFF_RADIO]: {
        id: SOUND_IDS.SFX_BUFF_RADIO,
        label: "SFX Radio Komando Korlap",
        category: "SFX",
        file: "sfx_buff_radio.wav",
        aliases: ["sfx_buff_radio", "radio", "korlap"],
        volume: 0.55,
        loop: false,
        minIntervalMs: 300
    },
    [SOUND_IDS.SFX_SONIC]: {
        id: SOUND_IDS.SFX_SONIC,
        label: "SFX Ledakan Gelombang Sonik",
        category: "SFX",
        file: "sfx_sonic.wav",
        aliases: ["sfx_sonic", "sonic", "bass", "komando"],
        volume: 0.5,
        loop: false,
        minIntervalMs: 140
    },
    [SOUND_IDS.SFX_EGG_SPLASH]: {
        id: SOUND_IDS.SFX_EGG_SPLASH,
        label: "SFX Cipratan Telur",
        category: "SFX",
        file: "sfx_egg_splash.wav",
        aliases: ["sfx_egg_splash", "egg", "telur", "splash"],
        volume: 0.48,
        loop: false,
        minIntervalMs: 130
    },
    [SOUND_IDS.SFX_CAMERA_FLASH]: {
        id: SOUND_IDS.SFX_CAMERA_FLASH,
        label: "SFX Jepretan Kamera Pers",
        category: "SFX",
        file: "sfx_camera_flash.wav",
        aliases: ["sfx_camera_flash", "camera", "kamera", "flash", "pers"],
        volume: 0.42,
        loop: false,
        minIntervalMs: 140
    },
    [SOUND_IDS.SFX_GUNSHOT]: {
        id: SOUND_IDS.SFX_GUNSHOT,
        label: "SFX Tembakan Senapan",
        category: "SFX",
        file: "sfx_gunshot.wav",
        aliases: ["sfx_gunshot", "gunshot", "tentara", "senapan"],
        volume: 0.38,
        loop: false,
        minIntervalMs: 100
    },
    [SOUND_IDS.SFX_CANNON]: {
        id: SOUND_IDS.SFX_CANNON,
        label: "SFX Meriam Tank Anoa",
        category: "SFX",
        file: "sfx_cannon.wav",
        aliases: ["sfx_cannon", "cannon", "meriam", "tank", "anoa"],
        volume: 0.56,
        loop: false,
        minIntervalMs: 320
    },
    [SOUND_IDS.SFX_SKILL_ACTIVATE]: {
        id: SOUND_IDS.SFX_SKILL_ACTIVATE,
        label: "SFX Aktivasi Skill Hujan Petasan",
        category: "SFX",
        file: "sfx_skill_activate.wav",
        aliases: ["sfx_skill_activate", "skill", "whistle", "launch"],
        volume: 0.54,
        loop: false,
        minIntervalMs: 400
    },
    [SOUND_IDS.SFX_BASE_HIT]: {
        id: SOUND_IDS.SFX_BASE_HIT,
        label: "SFX Benturan Markas",
        category: "SFX",
        file: "sfx_base_hit.wav",
        aliases: ["sfx_base_hit", "base", "markas", "panggung"],
        volume: 0.44,
        loop: false,
        minIntervalMs: 650
    },
    [SOUND_IDS.SFX_PAUSE]: {
        id: SOUND_IDS.SFX_PAUSE,
        label: "SFX Jeda Permainan",
        category: "SFX",
        file: "sfx_pause.wav",
        aliases: ["sfx_pause", "pause", "resume"],
        volume: 0.45,
        loop: false,
        minIntervalMs: 120
    }
});

const BATTLE_BGM_PLAYLIST = Object.freeze([
    SOUND_IDS.BGM_BATTLE,
    SOUND_IDS.BGM_BATTLE_2
]);
