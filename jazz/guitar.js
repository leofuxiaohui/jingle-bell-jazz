// Local coordinates in the 360 × 900 guitar drawing. The nut and bridge set the
// speaking length of each string, shared by the frets and the picking animation.
window.jazzGuitar = `
<defs>
  <radialGradient id="jgCherry" cx=".41" cy=".39" r=".67">
    <stop stop-color="#ff6a3f"/><stop offset=".58" stop-color="#f14326"/>
    <stop offset=".83" stop-color="#da2a22"/><stop offset=".97" stop-color="#ac2126"/>
    <stop offset="1" stop-color="#7d1b27"/>
  </radialGradient>
  <linearGradient id="jgGilt" x2=".8" y2="1">
    <stop stop-color="#fff6cc"/><stop offset=".27" stop-color="#ffcf59"/>
    <stop offset=".53" stop-color="#ffed9a"/><stop offset=".57" stop-color="#e99d31"/>
    <stop offset=".91" stop-color="#a84928"/><stop offset=".99" stop-color="#f6bf65"/>
  </linearGradient>
  <linearGradient id="jgEbony" x2=".97" y2=".05">
    <stop stop-color="#16152a"/><stop offset=".41" stop-color="#453043"/>
    <stop offset=".8" stop-color="#262137"/><stop offset="1" stop-color="#121429"/>
  </linearGradient>
  <pattern id="jgHatch" width="5" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(36)">
    <path d="M1 0v6 M4.3 2l.1 3" stroke="#64152b" stroke-width=".83"/>
  </pattern>
  <pattern id="jgSpeck" width="7" height="7" patternUnits="userSpaceOnUse">
    <path d="M1 2h.4 M4 5.5h.4" stroke="#70202b" stroke-width="1.55" stroke-linecap="round"/>
  </pattern>
  <path id="jgTop" d="M180 497
    C155 497 146 529 124 515 C106 503 124 463 101 462
    C75 460 47 502 49 542 C49 582 83 601 76 636
    C69 670 18 694 21 759 C24 832 92 877 180 877
    C279 876 336 828 339 763 C342 698 293 677 284 641
    C274 607 308 583 311 548 C315 507 285 466 263 469
    C239 471 258 506 236 518 C211 529 210 498 180 497Z"/>
  <g id="jgSoundhole">
    <path d="M102 654Q90 652 85 670 L73 726Q69 743 53 745"
      fill="none" stroke="#871c29" stroke-width="4"/>
    <path d="M105 667
      C103 659 97 661 95 670 L89 695 L94 693 L92 698 L87 700
      C80 728 74 748 57 749 C41 752 43 732 54 732 C64 731 62 741 58 743
      C67 742 66 722 75 704 L69 705 L72 700 L77 698
      C84 673 93 649 107 650 C120 650 119 670 105 667Z"
      fill="#191626" stroke="#ffb271" stroke-width="1.35"/>
    <path d="M92 673Q83 718 70 736" fill="none" stroke="#9e2921" stroke-width="1.5"/>
  </g>
  <g id="jgDial" stroke="#33192a">
    <ellipse rx="13" ry="11" cx="1" cy="3" fill="#742033" opacity=".68" stroke="none"/>
    <circle r="11.7" fill="#4f2830" stroke-width="2.5"/>
    <circle r="10" cy="-1.4" fill="url(#jgGilt)" stroke-width="1.6"/>
    <circle r="7.3" cy="-1.4" fill="#f1a134" stroke-width="1.6" stroke-dasharray="1 1.7"/>
    <circle r="5" cy="-1.4" fill="#ffe595" stroke-width="1.1"/>
    <path d="M0-10V-5" stroke-width="2.4"/><path d="M-7-5Q-5-9 1-9" stroke="#fff9c1" fill="none"/>
  </g>
  <g id="jgTuner" stroke="#231b31" stroke-width="2.3">
    <path d="M5-3H-24V3H5" fill="url(#jgGilt)"/>
    <path d="M-15-6L-22-10Q-29-13-30-4Q-32 13-23 10L-15 6Z" fill="url(#jgGilt)"/>
    <path d="M-27-3Q-26-9-20-5" stroke="#fff8cd" fill="none"/>
    <path d="M-10-5H-7V5H-10Z" fill="#e59a33" stroke-width="1.2"/>
  </g>
  <g id="jgPickup" stroke="#231a2a">
    <rect x="-46" y="-23" width="92" height="48" rx="5" fill="#742133" opacity=".64" transform="translate(2 3)" stroke="none"/>
    <rect x="-46" y="-23" width="92" height="46" rx="5" fill="#ffeba5" stroke-width="2.5"/>
    <rect x="-42" y="-20" width="84" height="40" rx="4" fill="#352234" stroke-width="2"/>
    <rect x="-34" y="-17" width="68" height="34" rx="5" fill="url(#jgGilt)" stroke-width="1.6"/>
    <path d="M-32-7V-11Q-32-15-28-15H29M-32-3H32" stroke="#fff4c8" fill="none" stroke-width="2.4"/>
    <path d="M-30 5H30 M-29 13H29" stroke="#8b402c" opacity=".54" stroke-width="1.4"/>
    ${[-38, 38].map(x => `<circle cx="${x}" r="2.4" fill="#f8ce85"/>`).join("")}
    ${Array.from({length:6}, (_, i) => `<g transform="translate(${i*9.8-24.5} -8)">
      <circle r="3.3" fill="#d5963e" stroke-width="1.2"/><path d="M-2 1L2-1" stroke-width="1.4"/></g>`).join("")}
  </g>
</defs>
<g id="jgInstrument" stroke-linecap="round" stroke-linejoin="round">
  <g id="jgBody">
    <use href="#jgTop" fill="#73182d" stroke="#221b30" stroke-width="15" transform="translate(0 4)"/>
    <use href="#jgTop" fill="url(#jgCherry)" stroke="#fff1bf" stroke-width="10"/>
    <use href="#jgTop" fill="none" stroke="#6e2432" stroke-width="6"/>
    <use href="#jgTop" fill="none" stroke="#ffdd87" stroke-width="3.5"/>
    <use href="#jgTop" fill="none" stroke="#701e2c" stroke-width="1" transform="translate(2 8) scale(.989 .987)"/>
    <path d="M103 468 C86 519 126 528 127 526 Q96 525 103 468
      M73 583 Q106 625 64 686 Q103 640 73 583
      M271 497 C315 550 252 588 273 645 C270 606 304 580 303 542 Q294 500 271 497
      M35 791Q78 858 185 850 Q315 839 326 739 C363 868 102 930 35 791" fill="#a7232e" opacity=".43"/>
    <path d="M266 476 Q288 556 260 609 Q261 630 275 648 Q275 614 290 592 Q328 530 266 476
      M49 813Q113 873 222 845 Q311 828 314 725L323 712 C389 877 121 925 49 813
      M66 676 Q113 610 54 543Q50 571 76 607Q89 638 66 676" fill="url(#jgHatch)" opacity=".77"/>
    <path d="M282 671Q314 709 311 765 C296 839 203 870 129 848Q301 826 282 671" fill="url(#jgSpeck)" opacity=".35"/>
    <path d="M79 597 C48 553 55 500 98 471 Q68 515 79 597
      M92 630C95 689 25 699 45 784 C17 701 81 688 92 630
      M257 483 Q269 458 290 504 Q266 479 257 509
      M96 819 Q135 843 203 834 Q147 851 96 819" fill="#ff905b" opacity=".92"/>
    <path d="M63 526Q67 500 85 484M63 534l.4 12M42 713q-8 15-8 35
      M35 761q1 10 5 16M111 517l7 5M259 503l1-9" fill="none" stroke="#ffde99" stroke-width="3.3"/>
    <path d="M60 575Q31 515 78 468 M43 702Q21 729 29 769 M63 833 Q104 868 165 870
      M296 496Q323 536 291 589 M293 665Q345 713 334 775 M281 857 Q305 844 317 825"
      fill="none" stroke="#321b33" stroke-width="1.2"/>
    <use href="#jgSoundhole" x="-5"/><use href="#jgSoundhole" transform="translate(367 0) scale(-1 1)"/>
    <path d="M211 539 Q220 542 233 549 C246 559 259 585 258 604
      L247 665 Q243 693 217 711 L209 703Z" fill="#882537" opacity=".75" transform="translate(3 5)"/>
    <path d="M209 542 Q249 554 256 601 L244 662 Q241 691 213 709Z"
      fill="#221c2d" stroke="#421932" stroke-width="8"/>
    <path d="M209 542 Q249 554 256 601 L244 662 Q241 691 213 709Z"
      fill="#292238" stroke="#ffe4aa" stroke-width="3.5"/>
    <path d="M214 551Q247 564 248 605L233 659L221 678Z" fill="#493045"/>
    <path d="M233 579l-6 19 M240 593l-10 31 M238 627l-9 19" stroke="#95604c" stroke-width="2.2"/>
    <circle cx="235" cy="671" r="3.8" fill="url(#jgGilt)" stroke="#21192b" stroke-width="2"/>
    <use href="#jgDial" transform="translate(257 775) rotate(-23)"/>
    <use href="#jgDial" transform="translate(301 770) rotate(9)"/>
    <use href="#jgDial" transform="translate(241 816) rotate(42)"/>
    <use href="#jgDial" transform="translate(283 808) rotate(-46)"/>
    <circle cx="229" cy="737" r="10" fill="#292033" stroke="#ffe4ad" stroke-width="2.6"/>
    <path d="M229 736l3-12" stroke="#231b2c" stroke-width="6"/>
    <path d="M229 736l3-12" stroke="#edb54a" stroke-width="3"/>
    <ellipse cx="233" cy="726" ry="7.5" rx="5.3" fill="#ffecb4" stroke="#24182e" stroke-width="2"/>
  </g>
  <g id="jgNeck">
    <path d="M155 126L145 580H215L205 126Z" fill="#271e31" stroke="#1b152a" stroke-width="5"/>
    <path d="M157 126L147 578H213L203 126Z" fill="url(#jgEbony)" stroke="#ffe5a8" stroke-width="3.3"/>
    ${Array.from({length:22}, (_, i) => {
      const fret = i+1, position = n => 619*(1-2**(-n/12));
      const d = position(fret), y = (126+d).toFixed(1), width = (21+d/45).toFixed(1);
      const center = (126+(d+position(i))/2).toFixed(1);
      return `<g transform="translate(180 ${y})">
        <path d="M-${width} 1H${width}" stroke="#160f22" stroke-width="3.8"/>
        <path d="M-${width} 0H${width}" stroke="#eeaf69" stroke-width="1.7"/>
      </g>` + ([3,5,7,9,12,15,17,19,21].includes(fret) ?
      `<g transform="translate(180 ${center}) scale(1 ${(1-d/840).toFixed(2)})" fill="${fret === 12 ? "#ffcd63" : "#ffefc7"}">
        <path d="M-17-3L-1-8V3L-17 8Z M1-3L17-8V3L1 8Z"/>
        <path d="M-3-6L-15 5L-15-2ZM15-6L3 5L3-2Z" fill="#79c7c0"/>
      </g>` : "");
    }).join("")}
  </g>
  <g id="jgHead">
    <use href="#jgTuner" x="150" y="39"/><use href="#jgTuner" x="153" y="68"/><use href="#jgTuner" x="156" y="97"/>
    <g transform="translate(360 0) scale(-1 1)">
      <use href="#jgTuner" x="150" y="39"/><use href="#jgTuner" x="153" y="68"/><use href="#jgTuner" x="156" y="97"/>
    </g>
    <path d="M157 125Q147 111 146 80L140 23Q163 24 180 12Q198 24 220 23L214 80Q213 111 203 125Z"
      fill="url(#jgEbony)" stroke="#1a172a" stroke-width="5"/>
    <path d="M158 125Q148 111 147 80L141 24Q163 25 180 13Q198 25 219 24L213 80Q212 111 202 125Z"
      fill="none" stroke="#ffdda0" stroke-width="2.7"/>
    <path d="M156 29Q169 27 180 21Q193 28 205 29M164 34L175 31M185 31L196 34"
      fill="none" stroke="#f9b554" stroke-width="2.3"/>
    <path d="M180 32Q181 54 194 57Q181 60 180 84Q179 60 166 57Q179 54 180 32" fill="#ffe9a2"/>
    <path d="M180 46L185 57L180 68L175 57Z" fill="#e7472e"/>
    <circle cx="180" cy="87" r="2" fill="#ffa866"/>
    <path d="M180 95L186 115H174Z" fill="#151224" stroke="#ffc76b" stroke-width="1.1"/>
    ${[97,68,39,39,68,97].map((y, i) => {
      const x = [162,159,156,204,201,198][i];
      return `<path d="M${161.5+i*7.4} 126L${x} ${y}" stroke="#d6bb96" stroke-width="1.5"/>
        <circle cx="${x}" cy="${y}" r="6.3" fill="url(#jgGilt)" stroke="#161527" stroke-width="2"/>
        <circle cx="${x}" cy="${y}" r="2.5" fill="#41212a"/>`;
    }).join("")}
    <rect x="155" y="122" width="50" height="7" rx="2" fill="#fff2c1" stroke="#25172b" stroke-width="2.5"/>
  </g>
  <g id="jgHardware">
    <use href="#jgPickup" transform="translate(180 607)"/>
    <use href="#jgPickup" transform="translate(180 686) rotate(180)"/>
    <path d="M153 767L166 873H194L207 767Z" stroke="#762232" fill="#882335" stroke-width="4" opacity=".6"/>
    <path d="M149 767L165 875H195L211 767L204 771L190 869H170L156 771Z"
      fill="url(#jgGilt)" stroke="#362033" stroke-width="2.4"/>
    <path d="M145 766Q180 773 215 766L210 797Q191 805 180 821Q167 805 150 797Z"
      fill="url(#jgGilt)" stroke="#30192a" stroke-width="3"/>
    <path d="M156 781L180 787L204 781L203 788L180 795L156 788Z M180 797L186 803L180 809L174 803Z" fill="#331d30"/>
    <path d="M167 843L180 834L193 843L195 874L165 874Z" fill="#27182c" stroke="#ffc869" stroke-width="3"/>
    <path d="M180 840L186 854L180 868L174 854Z" fill="#ffdd88"/>
    <rect x="141" y="737" width="78" height="17" rx="6" fill="url(#jgGilt)" stroke="#371d2a" stroke-width="2.8"/>
    <path d="M147 747H213" stroke="#371d2a" stroke-width="7"/>
    ${Array.from({length:6}, (_,i) => `<g transform="translate(${154+10.4*i} 745)">
      <rect x="-4.2" y="-5.4" width="8.4" height="10.8" rx="1" fill="#ffe594" stroke="#342035" stroke-width="1.4"/>
      <path d="M0 2V26" stroke="#5e3027" stroke-width="2.2"/>
      <path d="M0 2V26" stroke="#ffdda1" stroke-width="1.2"/>
      <circle cy="26" r="2.6" fill="#4b2531" stroke="#ffd869"/>
    </g>`).join("")}
  </g>
  <g id="jgStrings" fill="none">
    ${Array.from({length:6}, (_,i) => {
      const d = "M"+(161.5+i*7.4).toFixed(1)+" 126L"+(154+10.4*i).toFixed(1)+" 745";
      return `<path d="${d}" stroke="#20172d" stroke-width="3" opacity=".62"/>
        <path id="string${i}" d="${d}" stroke="${i<3 ? "#efd19b" : "#ffeecd"}" stroke-width="${(1.8-.14*i).toFixed(2)}"/>`;
    }).join("")}
  </g>
</g>`;
