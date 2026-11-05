// Gerado por scripts/gerar-mascote.mjs — não edite à mão.
// Nós de cada arquivo em public/mascot/v1/ (peças com esqueleto e itens presos aos ossos).
export const MASCOT_MANIFEST = {
  "knight": {
    "skinned": [
      "Knight_ArmLeft",
      "Knight_ArmRight",
      "Knight_Body",
      "Knight_Head",
      "Knight_LegLeft",
      "Knight_LegRight"
    ],
    "attached": [
      "1H_Sword",
      "1H_Sword_Offhand",
      "2H_Sword",
      "Badge_Shield",
      "Knight_Cape",
      "Knight_Helmet",
      "Rectangle_Shield",
      "Round_Shield",
      "Spike_Shield"
    ]
  },
  "mage": {
    "skinned": [
      "Mage_ArmLeft",
      "Mage_ArmRight",
      "Mage_Body",
      "Mage_Head",
      "Mage_LegLeft",
      "Mage_LegRight"
    ],
    "attached": [
      "1H_Wand",
      "2H_Staff",
      "Mage_Cape",
      "Mage_Hat",
      "Spellbook",
      "Spellbook_open"
    ]
  },
  "rogue": {
    "skinned": [
      "Rogue_ArmLeft",
      "Rogue_ArmRight",
      "Rogue_Body",
      "Rogue_Head",
      "Rogue_LegLeft",
      "Rogue_LegRight"
    ],
    "attached": [
      "1H_Crossbow",
      "2H_Crossbow",
      "Knife",
      "Knife_Offhand",
      "Rogue_Cape",
      "Throwable"
    ]
  },
  "rogue_hooded": {
    "skinned": [
      "Rogue_ArmLeft",
      "Rogue_ArmRight",
      "Rogue_Body",
      "Rogue_Head_Hooded",
      "Rogue_LegLeft",
      "Rogue_LegRight"
    ],
    "attached": [
      "1H_Crossbow",
      "2H_Crossbow",
      "Knife",
      "Knife_Offhand",
      "Rogue_Cape",
      "Throwable"
    ]
  },
  "barbarian": {
    "skinned": [
      "Barbarian_ArmLeft",
      "Barbarian_ArmRight",
      "Barbarian_Body",
      "Barbarian_Head",
      "Barbarian_LegLeft",
      "Barbarian_LegRight"
    ],
    "attached": [
      "1H_Axe",
      "1H_Axe_Offhand",
      "2H_Axe",
      "Barbarian_Cape",
      "Barbarian_Hat",
      "Barbarian_Round_Shield",
      "Mug"
    ]
  },
  "animations": [
    "2H_Melee_Idle",
    "Block",
    "Cheer",
    "Idle",
    "Interact",
    "Jump_Full_Short",
    "Running_A",
    "Sit_Floor_Idle",
    "Spellcasting",
    "Unarmed_Idle",
    "Use_Item",
    "Walking_A"
  ]
} as const;
