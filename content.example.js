/* ==========================================================================
   THE PREETHI CORNER: example content (copy to private/content.js)
   --------------------------------------------------------------------------
   • This file lives in /private and is git-ignored. It never gets committed.
   • Put your photos and voice note in   private/assets/   with the exact
     filenames listed below. Anything missing is simply hidden (no empty
     frames, no broken images).
   • Every photo lets you override:
       alt     : what a screen reader says (describe what's in the photo)
       caption : the little handwritten line under the print ("" = none)
       focus   : crop position, as "X% Y%".  "50% 50%" = centre,
                 "50% 20%" = keep the top (faces), "30% 50%" = shift left.
   • Run  npm run check  after editing to catch typos and missing files.
   ========================================================================== */

window.PREETHI_CORNER = {

  /* ---------- PHOTOS & VOICE (files go in private/assets/) ---------------- */
  photos: {
    PHOTO_01_EARLY_TOGETHER: {
      file: "PHOTO_01_EARLY_TOGETHER.jpg",
      alt: "[alt]",
      caption: "[caption]",
      focus: "50% 40%"
    },
    PHOTO_02_CANDID: {
      file: "PHOTO_02_CANDID.jpg",
      alt: "[alt]",
      caption: "",
      focus: "50% 40%"
    },
    PHOTO_03_LITTLE_THING: {
      file: "PHOTO_03_LITTLE_THING.jpg",
      alt: "[alt]",
      caption: "",
      focus: "50% 50%"
    },
    PHOTO_04_CORNER: {
      file: "PHOTO_04_CORNER.jpg",
      alt: "[alt]",
      caption: "",
      focus: "50% 50%"
    },
    PHOTO_05_RECENT_FAVORITE: {
      file: "PHOTO_05_RECENT_FAVORITE.jpg",
      alt: "[alt]",
      caption: "",
      focus: "50% 40%"
    }
  },

  voice: {
    // iPhone Voice Memos → Share → Save to Files gives you an .m4a. Rename it to this.
    file: "VOICE_01_MWAH.m4a",
    button: "[button]",
    pauseLabel: "[pauseLabel]"
  },

  /* ---------- SCENE 1 / THE FIRST PAGE ----------------------------------- */
  cover: {
    stamp: "[stamp]",
    line: "[line]",
    sub: "",          // optional small line under it
    since: "",        // "YYYY-MM-DD": shows a live together-for counter
    sinceLabel: "together for",
    button: "[button]"
  },

  firstPage: {
    noteLabel: "[noteLabel]",
    noteExcerpt: "[noteExcerpt]",
    annotation: "[annotation]",
    next: "[next]"
  },

  /* ---------- SCENE 2 / THE THINGS THAT BECAME OURS ---------------------- */
  ourThings: {
    heading: "[heading]",
    notes: [
      { doodle: "coffee", text: "[text]" },
      { doodle: "dogs",   text: "[text]" },
      { doodle: "decks",  text: "[text]" },
      { doodle: "mango",  text: "[text]" }
    ],
    next: "[next]"
  },

  /* ---------- SCENE 3 / THE PREETHI CORNER ------------------------------- */
  corner: {
    heading: "[heading]",
    lead: "[lead]",
    heaterButton: "[heaterButton]",
    heaterOnLabel: "[heaterOnLabel]",
    skipLink: "[skipLink]",
    tapHint: "[tapHint]",
    tapNotes: {
      heater: { label: "[label]", text: "[text]" },
      bart:   { label: "[label]", text: "[text]" },
      pillow: { label: "[label]", text: "[text]" },
      hoodie: { label: "[label]", text: "[text]", photo: "", photoAlt: "" },
      decks:  { label: "[label]", text: "[text]" },
      flowers: { label: "[label]", text: "[text]", photo: "", photoAlt: "" },
      window: { label: "[label]", text: "[text]" }
    },
    allFound: "[allFound]",
    herWordsLabel: "[herWordsLabel]",
    herWords: "[herWords]",
    // optional one-line reply under her words, in your handwriting ("" = none)
    herWordsReply: "",
    letterButton: "[letterButton]"
  },

  /* ---------- SCENE 4 / THE LETTER --------------------------------------- */
  letter: {
    envelopeLabel: "[envelopeLabel]",
    openButton: "[openButton]",
    greeting: "[greeting]",
    before: [
      "[paragraph]"
    ],

    // ↓↓↓ ONE real memory, in your own words. Leave as "" and it won't appear at all.
    oneRealMemory: "",

    after: [
      "[paragraph]",
      "[paragraph]",
      "[paragraph]"
    ],
    squeezeButton: "",  // optional button after the signature that bursts hearts
    squeezeNotes: [],  // lines shown on each tap
    closing: "[closing]",
    signature: "[signature]",
    startOver: "[startOver]"
  }
};
