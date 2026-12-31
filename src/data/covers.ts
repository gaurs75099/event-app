// Local vector artwork keeps the feed usable before network images arrive.
function illustration(background: string, accent: string, motif: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 400" width="800" height="400">
    <rect width="800" height="400" fill="${background}"/>
    <circle cx="120" cy="405" r="240" fill="${accent}" opacity=".35"/>
    <circle cx="740" cy="20" r="210" fill="${accent}"/>
    <path d="M-20 300L285 -10M-20 335L320 -10M-20 370L355 -10M490 420L800 110M530 420L800 150" stroke="white" stroke-width="3" opacity=".4"/>
    <g transform="translate(400,200)" fill="none" stroke="#fff6e4" stroke-width="18" stroke-linecap="round" stroke-linejoin="round">${motif}</g>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export const covers = {
  Tech: illustration('#282062', '#795aff', '<path d="M-75 -55L-135 0L-75 55M75 -55L135 0L75 55M28 -82L-28 82"/>'),
  Sports: illustration('#005960', '#00ac90', '<circle r="85"/><path d="M-85 0H85M0 -85V85M-60 -60Q10 0 -60 60M60 -60Q-10 0 60 60"/>'),
  Music: illustration('#721a60', '#ed538c', '<path d="M-135 -20V20M-90 -50V50M-45 -30V30M0 -85V85M45 -50V50M90 -65V65M135 -15V15"/>'),
  Food: illustration('#9a321e', '#f98b39', '<path d="M-110 -5H110Q95 78 0 78Q-95 78 -110 -5M-50 -40Q-65 -60 -50 -82M0 -40Q-15 -60 0 -82M50 -40Q35 -60 50 -82"/>'),
  Other: illustration('#16427c', '#358fe3', '<path d="M0 -90Q10 -10 90 0Q10 10 0 90Q-10 10 -90 0Q-10 -10 0 -90Z"/>'),
};
