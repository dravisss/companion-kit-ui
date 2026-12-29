import type { CSSProperties, ReactNode } from "react";
import type { CharacterId, MascotState } from "./characters";

const K = "var(--ck-etch-ink, #191b21)";
const P = "var(--ck-etch-paper, #fbf8ef)";
const A =
  "color-mix(in srgb, var(--ck-etch-tone) 91%, var(--ck-etch-hue, var(--ck-etch-paper, #fbf8ef)))";
export const pigments: Record<CharacterId, string> = {
  sprout: "#b53b1e",
  ghost: "#3854b5",
  pebble: "#c95529",
  bot: "#bc431f",
  orb: "#274fc3",
  mushroom: "#c14428",
};
type ArtProps = {
  id: CharacterId;
  state: MascotState;
  size: number;
  amplitude?: number;
};
type Drawing = { fine: boolean; bold: boolean; state: MascotState };
type PartProps = {
  at: string;
  children: ReactNode;
  part?: "lead" | "return" | "trail";
};
function Part({ at, children, part = "lead" }: PartProps) {
  return (
    <g className={"ck-etch-" + part} style={{ transformOrigin: at }}>
      {children}
    </g>
  );
}
function Lines({
  n,
  draw,
  color = P,
  width = 1.2,
}: {
  n: number;
  draw: (i: number) => string;
  color?: string;
  width?: number;
}) {
  return (
    <path
      fill="none"
      d={Array.from({ length: n }, (_, i) => draw(i)).join(" ")}
      stroke={color}
      strokeWidth={width}
    />
  );
}
function Lens({
  x,
  y,
  r,
  shut = false,
}: {
  x: number;
  y: number;
  r: number;
  shut?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r + 1.5} fill={K} />
      <circle r={r} fill={P} />
      {shut ? (
        <path stroke={K} strokeWidth={r * 0.48} d={`M${-r} 0H${r}`} />
      ) : (
        <g className="ck-etch-gaze">
          <circle r={r * 0.68} fill={A} />
          <circle r={r * 0.37} fill={K} />
          <circle cx={r * 0.27} cy={-r * 0.24} r={r * 0.15} fill={P} />
        </g>
      )}
    </g>
  );
}

/** Optical cuts, redrawn for the 16–24 px grid instead of shrinking the hatching. */
function Stamp({ id, state }: ArtProps) {
  const marks: Record<CharacterId, ReactNode> = {
    sprout: (
      <>
        <path d="M4 20 73 49 105 109 35 86ZM87 122 142 48 187 9 164 84 118 115 75 195 55 174Z" />
        <path fill={A} d="M116 131 186 113 152 158 113 156Z" />
      </>
    ),
    ghost: (
      <>
        <path d="M8 158 30 51 88 12 150 27 184 65 104 54 81 94 172 156 96 147 27 195 58 125Z" />
        <path fill={A} d="M96 67 184 87 133 100 125 131 93 103Z" />
      </>
    ),
    pebble: (
      <>
        <path d="M48 15 147 23 173 46 26 84ZM25 148 162 110 148 162 74 187 36 173Z" />
        <path fill={A} d="M16 99 167 60 191 86 6 134Z" />
      </>
    ),
    bot: (
      <>
        <path d="M25 63 71 23 135 42 195 84 83 70 128 128 103 162 83 138 38 151 6 117 71 104ZM58 160 79 152 77 186 49 186ZM113 162 136 141 156 186 127 186Z" />
        <circle cx="75" cy="53" r="18" fill={P} />
        <circle cx="75" cy="53" r="11" fill={A} />
      </>
    ),
    orb: (
      <>
        <path
          fillRule="evenodd"
          d="M100 12a88 88 0 1 0 .1 0ZM100 34a66 66 0 1 0 .1 0Z"
        />
        <path d="M2 133 188 43 199 65 14 155Z" />
        <path d="M100 54 145 100 100 146 55 100Z" fill={A} />
      </>
    ),
    mushroom: (
      <>
        <path d="M5 97Q14 1 95 15Q162 13 195 82L119 75 76 103Z" fill={A} />
        <path d="M38 111 81 118Q51 129 75 186L43 161 45 124 16 145ZM91 110 131 90 114 143 137 195 83 150ZM139 92 170 91 156 126 188 151 145 147Z" />
      </>
    ),
  };
  return (
    <g fill={K} className="ck-etch-stamp" data-shut={state === "sleep"}>
      <g className="ck-etch-lead" style={{ transformOrigin: "100px 100px" }}>
        {marks[id]}
      </g>
    </g>
  );
}

function Gume({ fine, bold, state }: Drawing) {
  return (
    <>
      <path d="M101 99 77 121 52 167 45 194 68 177 90 144 111 112Z" />
      <path d="M92 119 62 169 81 150 99 124Z" fill={A} />
      <path d="M81 135 39 142 15 171 44 148 81 144ZM81 142 115 164 132 189 121 161 90 135Z" />
      {fine && (
        <path
          stroke={K}
          fill="none"
          strokeWidth="1.6"
          d="M49 146 20 149 9 158M117 163 147 172 166 171M54 170l16 5m-12-14 16 7m-12-16 19 8m-14-17 18 9"
        />
      )}
      <Part at="93px 107px" part="return">
        <path d="M91 114C52 103 18 77 9 13L57 34 76 59 80 80 94 92Z" />
        <path fill={A} d="M85 100 17 24 55 42 69 61Z" />
        <path fill={P} d="M18 33 83 102 49 78Z" />
        {fine && (
          <Lines
            n={10}
            width={1.1}
            color={K}
            draw={(i) => `M${25 + i * 5} ${35 + i * 5.2}l${7 + i * 0.5} -3`}
          />
        )}
        <path d="M91 116Q56 115 12 96Q58 83 91 116Z" />
        {fine && <path d="M25 97 80 111" stroke={P} />}
      </Part>
      <Part at="103px 94px">
        <path d="M96 110Q80 56 175 10L143 71 122 83 121 95Z" />
        <path fill={P} d="M105 91 165 21 123 79Z" />
        <path fill={A} d="M103 83Q107 53 157 27Z" />
        {fine && (
          <Lines
            n={11}
            width={1}
            draw={(i) =>
              `M${110 + i * 4} ${72 - i * 4.5}l${-6 + i * 0.4} ${-9 + i * 0.32}`
            }
          />
        )}
      </Part>
      <Part at="102px 112px" part="trail">
        <path d="M93 106 108 96 147 102 164 87 190 58 180 101 154 119 115 115 104 132Z" />
        <path d="M125 109 161 108 178 88 157 112Z" fill={P} />
        <path d="M104 117 123 145 165 131 180 116 152 155 119 157 92 129Z" />
        <path d="M128 148 158 139 150 148Z" fill={A} />
        <path d="M115 97 132 59 118 103 146 83 138 114 116 120Z" />
        <Lens x={119} y={104} r={bold ? 11 : 8.5} shut={state === "sleep"} />
      </Part>
      <circle cx="93" cy="116" r="10" fill={P} stroke={K} strokeWidth="3" />
      <path d="M85 119 99 109 102 113 88 123Z" fill={K} />
      {fine && (
        <path
          d="M119 92Q117 64 99 31M124 92Q154 79 181 24"
          stroke={K}
          strokeWidth="1.4"
          fill="none"
        />
      )}
    </>
  );
}
function Vulto({ fine, bold, state }: Drawing) {
  return (
    <>
      <Part at="82px 74px" part="trail">
        <path d="M96 40Q28 26 25 94Q22 139 5 164Q43 153 54 124Q56 164 19 194Q80 181 110 122L147 102Z" />
        <path fill={A} d="M28 177Q70 155 79 86L101 122Q70 175 28 177Z" />
        {fine && (
          <Lines
            n={8}
            width={1}
            draw={(i) =>
              `M${34 + i * 4} ${141 - i * 3} Q${39 + i * 4} 100 ${48 + i * 4} 85`
            }
          />
        )}
      </Part>
      <Part at="73px 105px" part="return">
        <path d="M62 86Q63 154 180 166L138 175Q157 182 189 186C97 200 49 158 62 86Z" />
        <path fill={A} d="M80 98Q101 146 166 142L190 154Q99 158 80 98" />
        {fine && (
          <Lines
            n={4}
            width={1}
            draw={(i) =>
              `M${67 + i * 5} ${134 + i * 7} Q108 ${172 + i * 4} 174 ${183 + i * 2}`
            }
          />
        )}
      </Part>
      <Part at="88px 98px">
        <path d="M32 113Q19 14 101 10Q159 9 184 65L139 55 126 79 115 131 86 119 73 70Z" />
        <path fill={A} d="M36 85Q42 7 109 20L85 32 70 55Z" />
        <path
          fill={P}
          stroke={K}
          strokeWidth="3"
          d="M90 54 140 51 146 72 177 93 147 95 147 104 139 105 142 111 135 111 134 125 107 118 87 95Z"
        />
        <path d="M79 46 165 58 120 73 100 76 111 115 81 96Z" />
        <path fill={A} d="M100 81 158 85 133 92 117 108Z" />
        {state !== "sleep" && (
          <path
            className="ck-etch-gaze"
            fill={P}
            d={bold ? "M110 61 139 59 117 71Z" : "M110 62 136 60 118 67Z"}
          />
        )}
        <path d="M140 56 153 76 187 96 159 71Z" />
        {fine && (
          <>
            <Lines
              n={11}
              width={1.1}
              draw={(i) =>
                `M${56 + i * 4} ${56 - i * 3} Q${94 + i * 2} ${-2 + i * 4} ${144 + i * 3} ${42 + i * 1.5}`
              }
            />
            <path
              fill="none"
              stroke={K}
              strokeWidth="1.5"
              d="M124 94 131 102 143 103M121 109l16 1M127 112l7 2"
            />
          </>
        )}
      </Part>
    </>
  );
}
function Falha({ fine, bold, state }: Drawing) {
  return (
    <>
      <Part at="91px 108px" part="trail">
        <path d="M21 141 159 104 178 115 150 171 86 191 44 178Z" />
        <path fill={P} d="M28 145 148 117 128 140 62 164Z" />
        <path fill={A} d="M68 171 123 147 91 182Z" />
        {fine && (
          <Lines
            color={K}
            n={15}
            draw={(i) =>
              `M${39 + i * 6.4} ${144 - i * 1.6}l${13 - i * 0.45} ${11 - i * 0.4}`
            }
          />
        )}
      </Part>
      <Part at="100px 94px" part="return">
        <path d="M19 88 151 55 181 66 192 94 25 134 8 119Z" />
        <path fill={A} d="M30 96 150 67 181 88 29 123 17 115Z" />
        <path d="M17 105 114 77 145 88 62 116Z" />
        <path fill={P} d="M40 100 109 83 125 89 64 108Z" />
        <Lens x={85} y={96} r={bold ? 13 : 9} shut={state === "sleep"} />
        {fine && (
          <Lines
            n={9}
            draw={(i) => `M${116 + 6 * i} ${81 - i * 1.5}l6 11`}
            color={K}
          />
        )}
      </Part>
      <Part at="101px 72px">
        <path d="M19 79 47 26 74 9 145 19 175 44Z" />
        <path fill={P} d="M33 67 54 33 74 16 136 24 109 40Z" />
        <path d="M33 67 77 25 109 40Z" />
        <path fill={A} d="M105 22 142 26 158 40 116 49 124 37Z" />
        {fine && (
          <>
            <Lines
              n={8}
              color={K}
              draw={(i) => `M${54 + i * 6} ${32 - i * 1.9}l14 7`}
            />
            <path d="M45 66 93 47M79 62 119 50" stroke={P} strokeWidth="1.4" />
          </>
        )}
      </Part>
      <path d="M13 74 3 84 10 92 17 86ZM168 142 182 134 173 151Z" fill={A} />
    </>
  );
}
function Rele({ fine, bold, state }: Drawing) {
  return (
    <>
      <Part at="91px 119px" part="trail">
        <path d="M58 109 46 151 64 175 39 184 90 184 61 146 88 117Z" />
        <path d="M115 108 146 139 132 174 166 185 116 184 133 144 87 118Z" />
        <circle cx="53" cy="149" r="7" fill={P} stroke={K} strokeWidth="3" />
        <circle cx="140" cy="141" r="6" fill={A} />
      </Part>
      <path d="M7 84 71 86 122 110 107 141 63 132 24 108 47 110Z" />
      <path fill={A} d="M27 92 61 94 84 114 62 119Z" />
      <path fill={P} d="M48 98 84 109 77 114Z" />
      {fine && (
        <Lines n={8} draw={(i) => `M${35 + i * 4} ${110 + i * 1.5}l-12 -1`} />
      )}
      <Part at="97px 115px" part="return">
        <path d="M82 122 30 56 54 36 113 108Z" />
        <path fill={P} d="M88 116 42 58 51 54 99 112Z" />
        <path d="M46 55 101 114" fill="none" stroke={K} strokeWidth="3" />
        <path d="M81 111 46 84 43 74 79 101Z" />
        <Part at="54px 51px">
          <path d="M17 63 39 28 61 14 127 24 191 65 124 60 79 74 47 68Z" />
          <path fill={A} d="M30 52 62 23 113 29 125 50 68 64Z" />
          <path
            fill={P}
            d="M134 36 176 59 137 52ZM83 30 111 35 114 44 84 46Z"
          />
          <path d="M106 59 178 72 116 77 79 72Z" />
          <Lens x={61} y={44} r={bold ? 19 : 16} shut={state === "sleep"} />
          {fine && (
            <>
              <Lines color={K} n={7} draw={(i) => `M${84 + i * 4} 33v12`} />
              <path
                d="M28 48 11 22M32 41 26 10M48 28 44 16"
                stroke={K}
                strokeWidth="2"
              />
              <circle cx="11" cy="21" r="4" fill={A} />
            </>
          )}
        </Part>
      </Part>
      <circle cx="96" cy="116" r="18" fill={P} stroke={K} strokeWidth="4" />
      <circle cx="96" cy="116" r="11" />
      <path stroke={P} strokeWidth="3" d="M90 122l12-12" />
    </>
  );
}
function Nadir({ fine, bold, state }: Drawing) {
  return (
    <>
      <Part at="100px 100px">
        <circle
          cx="100"
          cy="100"
          r="77"
          stroke={K}
          strokeWidth={bold ? 15 : 10}
          fill="none"
          strokeDasharray="172 21 92 9 141 49"
        />
        <path d="M100 3 117 26 97 40 83 27ZM103 197 91 175 109 168Z" />
        <path
          d="M33 32 47 43 34 59 19 44ZM172 139 183 146 157 175 150 160Z"
          fill={A}
        />
        {fine &&
          Array.from({ length: 48 }, (_, i) => (
            <path
              key={i}
              d={i % 4 ? "M100 10v5" : "M100 7v12"}
              transform={`rotate(${i * 7.5} 100 100)`}
              stroke={K}
              strokeWidth={i % 4 ? 1.5 : 3}
            />
          ))}
      </Part>
      <Part at="100px 100px" part="return">
        <ellipse
          cx="100"
          cy="100"
          rx="96"
          ry="30"
          transform="rotate(-34 100 100)"
          fill="none"
          stroke={A}
          strokeWidth={bold ? 9 : 5}
        />
        <path d="M2 130 18 124 26 141 9 151Z" />
        <circle cx="175" cy="44" r="9" stroke={K} strokeWidth="3" fill={P} />
      </Part>
      <circle cx="100" cy="100" r="58" />
      <path fill={A} d="M126 47A58 58 0 0 1 90 157Q149 98 126 47Z" />
      {fine && (
        <Lines
          n={16}
          width={1}
          draw={(i) =>
            `M${98 + i * 2} ${45 + i * 1.45}Q${164 + i * 1.7} 98 ${84 + i * 3.1} ${154 - i * 0.7}`
          }
        />
      )}
      <Part at="100px 100px" part="trail">
        <path
          d="M27 126 87 72 171 74 110 127Z"
          fill={P}
          stroke={K}
          strokeWidth="3"
        />
        <path d="M43 118 90 79 147 81 103 119Z" />
        <Lens x={96} y={99} r={bold ? 20 : 16} shut={state === "sleep"} />
      </Part>
    </>
  );
}
function Hifa({ fine, bold, state }: Drawing) {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <Part
          key={i}
          at="104px 82px"
          part={i === 0 ? "return" : i === 1 ? "trail" : "lead"}
        >
          <g
            fill="none"
            stroke={i === 1 ? A : K}
            strokeWidth={bold ? 8 : i === 0 ? 5 : 3.2}
          >
            <path
              d={
                [
                  "M52 77C2 126 85 126 11 160M103 76C59 128 151 150 81 192M147 78C111 121 201 134 157 168",
                  "M84 76C47 108 99 130 64 157Q43 175 64 185M129 82C104 114 169 128 131 176",
                  "M68 78Q20 101 58 136T25 184M116 83C72 133 153 142 109 188M159 82Q147 102 176 122T177 166",
                ][i]
              }
            />
          </g>
          {fine && (
            <Lines
              color={i === 1 ? A : K}
              width={1}
              n={4}
              draw={(j) =>
                `M${49 + i * 44 + j * 6} 85C${18 + i * 42 + j * 4} 133 ${91 + i * 38 + j * 3} 128 ${24 + i * 52 + j * 5} ${171 - j * 3}`
              }
            />
          )}
        </Part>
      ))}
      <Part at="100px 84px">
        <path d="M8 91Q12 63 36 42Q49 38 54 29L86 14Q103 14 113 10Q157 19 171 43L193 96Q150 82 119 99L83 96Q41 78 8 91Z" />
        <path
          fill={A}
          d="M16 80Q51 16 114 18Q155 27 169 50L184 86Q109 56 16 80Z"
        />
        <path d="M18 78Q67 59 97 22Q81 58 59 69ZM89 68 108 19 117 69ZM135 72 119 21 163 77Z" />
        {fine && (
          <>
            <Lines
              n={17}
              width={1.15}
              draw={(i) =>
                `M${77 + i * 3.9} ${24 + Math.abs(i - 8) * 1.2}Q${69 + i * 5} 45 ${29 + i * 8.9} ${74 + Math.abs(i - 8) * 0.6}`
              }
            />
            <Lines
              n={23}
              draw={(i) =>
                `M${20 + i * 7} ${84 - Math.sin((i / 22) * Math.PI) * 6}l3 8`
              }
              width={1.5}
            />
          </>
        )}
        <path d="M69 89Q100 59 134 89Q104 132 69 89Z" />
        <path d="M73 88Q101 73 128 89Q99 108 73 88Z" fill={P} />
        <Lens x={101} y={89} r={bold ? 15 : 11} shut={state === "sleep"} />
      </Part>
    </>
  );
}

const subjects = {
  sprout: Gume,
  ghost: Vulto,
  pebble: Falha,
  bot: Rele,
  orb: Nadir,
  mushroom: Hifa,
};
export function CharacterArt({ id, size, state, amplitude }: ArtProps) {
  const Subject = subjects[id];
  const strength =
    typeof amplitude === "number" && Number.isFinite(amplitude)
      ? Math.min(1, Math.max(0, amplitude))
      : undefined;
  return (
    <g
      className="ck-etch"
      data-id={id}
      data-state={state}
      data-driven={
        (state === "speaking" && strength !== undefined) || undefined
      }
      fill={K}
      style={
        {
          "--ck-etch-tone": pigments[id],
          "--ck-etch-gain": strength ?? 0,
        } as CSSProperties
      }
    >
      <g className="ck-etch-pose">
        {size < 30 ? (
          <Stamp id={id} size={size} state={state} />
        ) : (
          <Subject state={state} fine={size >= 94} bold={size < 54} />
        )}
      </g>
    </g>
  );
}
