// Map sites other than fights and "?" events (CONTENT.sites): the pedlar's shop and the campfire.
// Prose only; prices, odds and amounts come from the Road section of the tuning rack (DEF in engine.js).
window.CONTENT=window.CONTENT||{};
CONTENT.sites={
  shop:{
    title:'The Ash Pedlar', bg:'shop', label:'Pedlar',
    removeName:'Remove a card'
  },
  campfire:{
    title:'Campfire', bg:'camp', label:'Campfire',
    attune:{label:'Attune', title:'Attune'},
    body:'Someone kept this fire before you. The stones are blackened deep, and a spade stands in a mound of turned ash beside them, as if whoever dug here meant to come back.\n\nThe wood is dry. The night is long.',
    rest:{label:'Rest', result:'You sleep with your back to the stones. When you wake the fire is low and the ache has gone out of you.'},
    smith:{label:'Smith', title:'Smith a card',
      result:'You lay the steel in the coals until it glows the colour of the sky at dusk, then work it on a flat stone until the edge holds the firelight.'},
    dig:{label:'Dig',
      relic:'Under the ash the spade strikes metal. You lift it out, still warm.',
      cards:'The spade turns up a bundle wrapped in oilcloth. Inside, pages of someone’s teaching, kept dry.'},
    after:'The fire has burned down to coals. You could sit with it a while longer, or take to the road.',
    leave:{label:'Move on'}
  }
};
