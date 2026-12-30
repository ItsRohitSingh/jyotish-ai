import { Component, computed, input, signal } from '@angular/core';
import type { KundliChartData, PlanetPosition } from '../types';

interface Point {
  x: number;
  y: number;
}

interface NorthHouseSector {
  number: number;
  points: string;
  label: Point;
  planetAnchor: Point;
  columns: number;
}

interface SouthSignSector {
  signIndex: number;
  x: number;
  y: number;
}

const NORTH_SECTOR_HOUSE_MAP = [1, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2] as const;

function createNorthHouseSectors(): NorthHouseSector[] {
  const sectors = [
    {
      number: 1,
      vertices: [{ x: 250, y: 25 }, { x: 350, y: 125 }, { x: 250, y: 250 }, { x: 150, y: 125 }],
      label: { x: 250, y: 125 },
      planetAnchor: { x: 250, y: 167 },
    },
    {
      number: 2,
      vertices: [{ x: 250, y: 25 }, { x: 475, y: 25 }, { x: 350, y: 125 }],
      label: { x: 358, y: 58 },
      planetAnchor: { x: 358, y: 90 },
    },
    {
      number: 3,
      vertices: [{ x: 350, y: 125 }, { x: 475, y: 250 }, { x: 475, y: 25 }],
      label: { x: 433, y: 133 },
      planetAnchor: { x: 402, y: 160 },
    },
    {
      number: 4,
      vertices: [{ x: 475, y: 250 }, { x: 350, y: 375 }, { x: 250, y: 250 }, { x: 350, y: 125 }],
      label: { x: 350, y: 250 },
      planetAnchor: { x: 350, y: 292 },
    },
    {
      number: 5,
      vertices: [{ x: 475, y: 250 }, { x: 475, y: 475 }, { x: 350, y: 375 }],
      label: { x: 433, y: 367 },
      planetAnchor: { x: 402, y: 340 },
    },
    {
      number: 6,
      vertices: [{ x: 350, y: 375 }, { x: 250, y: 475 }, { x: 475, y: 475 }],
      label: { x: 358, y: 442 },
      planetAnchor: { x: 358, y: 410 },
    },
    {
      number: 7,
      vertices: [{ x: 250, y: 475 }, { x: 150, y: 375 }, { x: 250, y: 250 }, { x: 350, y: 375 }],
      label: { x: 250, y: 375 },
      planetAnchor: { x: 250, y: 333 },
    },
    {
      number: 8,
      vertices: [{ x: 250, y: 475 }, { x: 25, y: 475 }, { x: 150, y: 375 }],
      label: { x: 142, y: 442 },
      planetAnchor: { x: 142, y: 410 },
    },
    {
      number: 9,
      vertices: [{ x: 150, y: 375 }, { x: 25, y: 250 }, { x: 25, y: 475 }],
      label: { x: 67, y: 367 },
      planetAnchor: { x: 98, y: 340 },
    },
    {
      number: 10,
      vertices: [{ x: 25, y: 250 }, { x: 150, y: 125 }, { x: 250, y: 250 }, { x: 150, y: 375 }],
      label: { x: 150, y: 250 },
      planetAnchor: { x: 150, y: 292 },
    },
    {
      number: 11,
      vertices: [{ x: 25, y: 250 }, { x: 25, y: 25 }, { x: 150, y: 125 }],
      label: { x: 67, y: 133 },
      planetAnchor: { x: 98, y: 160 },
    },
    {
      number: 12,
      vertices: [{ x: 150, y: 125 }, { x: 250, y: 25 }, { x: 25, y: 25 }],
      label: { x: 142, y: 58 },
      planetAnchor: { x: 142, y: 90 },
    },
  ];

  return sectors.map(({ number, vertices, label, planetAnchor }) => ({
    number,
    points: vertices.map((point) => `${point.x},${point.y}`).join(' '),
    label,
    planetAnchor,
    columns: [1, 4, 7, 10].includes(number) ? 3 : 2,
  }));
}

@Component({
  selector: 'app-kundli-chart',
  standalone: true,
  template: `
    <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
      <div>
        <h3 class="font-display text-xl text-parchment">{{ division() === 'D1' ? 'Lagna Chart' : 'Navamsa Chart' }}</h3>
        <p class="text-xs text-slate-400">Select a house or planet for details</p>
      </div>
      <div class="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
        <button type="button" class="btn-secondary px-2 py-2 text-xs sm:px-3 sm:text-sm" [class.selected]="layout() === 'north'"
          [attr.aria-pressed]="layout() === 'north'" (click)="layout.set('north')">North Indian</button>
        <button type="button" class="btn-secondary px-2 py-2 text-xs sm:px-3 sm:text-sm" [class.selected]="layout() === 'south'"
          [attr.aria-pressed]="layout() === 'south'" (click)="layout.set('south')">South Indian</button>
        <button type="button" class="btn-secondary px-2 py-2 text-xs sm:px-3 sm:text-sm" [class.selected]="division() === 'D1'"
          [attr.aria-pressed]="division() === 'D1'" (click)="division.set('D1')">D1 Rashi</button>
        <button type="button" class="btn-secondary px-2 py-2 text-xs sm:px-3 sm:text-sm" [class.selected]="division() === 'D9'"
          [attr.aria-pressed]="division() === 'D9'" (click)="division.set('D9')">D9 Navamsa</button>
      </div>
    </div>

    @if (division() === 'D1') {
      <div class="text-xs text-slate-400 mb-2">{{ layoutLabel() }} · Lagna {{ chart().ascendant.sign }}</div>
    } @else {
      <div class="text-xs text-slate-400 mb-2">{{ layoutLabel() }} · D9 Lagna {{ chart().d9Ascendant.sign }}</div>
    }

    @if (layout() === 'north') {
      <svg viewBox="0 0 500 500" class="w-full max-w-xl mx-auto" role="img" aria-label="North Indian Kundli chart">
        <rect x="25" y="25" width="450" height="450" rx="2" fill="#09081a" stroke="#c99b45" stroke-width="2"/>
        @for (sector of northHouseSectors; track sector.number) {
          <g class="cursor-pointer" [class.selected]="isSelectedNorthSector(sector.number)"
            (click)="selectNorthSector(sector.number)">
            <polygon [attr.points]="sector.points"
              fill="transparent" stroke="#c99b45" stroke-width="1.25"
              [attr.opacity]="isSelectedNorthSector(sector.number) ? 1 : .72"/>
            <text [attr.x]="sector.label.x" [attr.y]="sector.label.y"
              text-anchor="middle" dominant-baseline="middle"
              fill="#c99b45" font-size="13" font-weight="700">{{ northHouseLabel(sector.number) }}</text>
            @for (planet of planetsForNorthSector(sector.number); track planet.name) {
              <g (click)="selectPlanet(planet); $event.stopPropagation()">
                <text [attr.x]="northPlanetPosition(sector, $index).x"
                  [attr.y]="northPlanetPosition(sector, $index).y"
                  text-anchor="middle" dominant-baseline="middle"
                  fill="#f4ecdc" font-size="11" font-weight="600" letter-spacing=".2">
                  <title>{{ planet.name }}{{ planet.isRetrograde ? ' (R)' : '' }} · {{ planet.sign }} {{ planet.degree.toFixed(2) }}°</title>
                  <tspan>{{ planetShortName(planet) }}{{ planet.isRetrograde ? 'R' : '' }}</tspan>
                  <tspan dx="3" fill="#c99b45" font-size="8" font-weight="500">
                    {{ planet.degree.toFixed(0).padStart(2, '0') }}°
                  </tspan>
                </text>
              </g>
            }
          </g>
        }
      </svg>
    } @else {
      <svg viewBox="0 0 500 500" class="w-full max-w-xl mx-auto" role="img" aria-label="South Indian Kundli chart">
        <rect x="0" y="0" width="500" height="500" fill="#09081a" stroke="#c99b45" stroke-width="2"/>
        <g stroke="#c99b45" stroke-width="1.2" fill="none" opacity=".72">
          @for (line of southGridLines; track line) {
            <path [attr.d]="line"/>
          }
        </g>
        @for (sign of southSigns; track sign.signIndex) {
          <g class="cursor-pointer" [class.selected]="isSelectedSign(sign.signIndex)"
            (click)="selectSign(sign.signIndex)">
            <rect [attr.x]="sign.x" [attr.y]="sign.y" width="125" height="125"
              fill="transparent" [attr.stroke]="isSelectedSign(sign.signIndex) ? '#f4ecdc' : 'transparent'"/>
            <text [attr.x]="sign.x + 16" [attr.y]="sign.y + 17"
              text-anchor="middle" dominant-baseline="middle"
              fill="#c99b45" font-size="12" font-weight="700">{{ sign.signIndex }}</text>
            @for (planet of planetsForSign(sign.signIndex); track planet.name) {
              <text [attr.x]="southPlanetPosition(sign, $index).x"
                [attr.y]="southPlanetPosition(sign, $index).y"
                text-anchor="middle" dominant-baseline="middle"
                fill="#f4ecdc" font-size="11" font-weight="600" letter-spacing=".2"
                (click)="selectPlanet(planet); $event.stopPropagation()">
                <title>{{ planet.name }}{{ planet.isRetrograde ? ' (R)' : '' }} · {{ planet.sign }} {{ planet.degree.toFixed(2) }}°</title>
                {{ planetShortName(planet) }}{{ planet.isRetrograde ? 'R' : '' }}
              </text>
            }
          </g>
        }
      </svg>
    }

    @if (selectedHouse()) {
      <div class="mt-3 rounded-xl border border-antique/20 bg-black/20 p-3 text-sm">
        <span class="text-antique font-semibold">House {{ selectedHouse() }}</span>
        <span class="text-slate-300"> · {{ houseSummary() }}</span>
      </div>
    }
    @if (selectedPlanet(); as planet) {
      <div class="mt-2 rounded-xl border border-antique/20 bg-black/20 p-3 text-sm">
        <span class="text-antique font-semibold">{{ planet.name }}</span>
        <span class="text-slate-300"> · {{ planet.sign }} {{ planet.degree.toFixed(2) }}° · {{ planet.nakshatra }} Pada {{ planet.pada }}</span>
        <span class="text-slate-400"> · {{ planet.dignity }}{{ planet.isCombust ? ' · Combust' : '' }}</span>
      </div>
    }
  `,
})
export class KundliChartComponent {
  readonly chart = input.required<KundliChartData>();
  readonly division = signal<'D1' | 'D9'>('D1');
  readonly layout = signal<'north' | 'south'>('north');
  readonly selectedHouse = signal<number | null>(null);
  readonly selectedPlanet = signal<PlanetPosition | null>(null);
  readonly northHouseSectors = createNorthHouseSectors();
  readonly southGridLines = [
    'M125 0V500 M250 0V500 M375 0V500',
    'M0 125H500 M0 250H500 M0 375H500',
  ];
  readonly southSigns: SouthSignSector[] = [
    { signIndex: 12, x: 0, y: 0 }, { signIndex: 1, x: 125, y: 0 },
    { signIndex: 2, x: 250, y: 0 }, { signIndex: 3, x: 375, y: 0 },
    { signIndex: 11, x: 0, y: 125 }, { signIndex: 4, x: 375, y: 125 },
    { signIndex: 10, x: 0, y: 250 }, { signIndex: 5, x: 375, y: 250 },
    { signIndex: 9, x: 0, y: 375 }, { signIndex: 8, x: 125, y: 375 },
    { signIndex: 7, x: 250, y: 375 }, { signIndex: 6, x: 375, y: 375 },
  ];
  readonly selectedPlanets = computed(() => {
    const house = this.selectedHouse();
    return house ? this.planetsFor(house) : [];
  });
  readonly houseSummary = computed(() => {
    const planets = this.selectedPlanets();
    return planets.length ? planets.map((planet) => `${planet.name} in ${planet.sign}`).join(', ') : 'No grahas in this house';
  });

  layoutLabel(): string {
    return this.layout() === 'north' ? 'North Indian Diamond' : 'South Indian Grid';
  }

  northPlanetPosition(sector: NorthHouseSector, index: number): Point {
    const column = index % sector.columns;
    const row = Math.floor(index / sector.columns);
    const spread = sector.columns === 2 ? 54 : 34;
    return {
      x: sector.planetAnchor.x + (column - (sector.columns - 1) / 2) * spread,
      y: sector.planetAnchor.y + row * 22,
    };
  }

  northHouseLabel(house: number): number {
    const houseForSector = this.northHouseForSector(house);
    if (this.division() === 'D1') {
      return this.chart().houses[houseForSector - 1].signIndex;
    }
    return ((this.chart().d9Ascendant.signIndex - 1 + houseForSector - 1) % 12) + 1;
  }

  northHouseForSector(sector: number): number {
    return NORTH_SECTOR_HOUSE_MAP[sector - 1];
  }

  planetsForNorthSector(sector: number): PlanetPosition[] {
    return this.planetsFor(this.northHouseForSector(sector));
  }

  isSelectedNorthSector(sector: number): boolean {
    return this.selectedHouse() === this.northHouseForSector(sector);
  }

  selectNorthSector(sector: number): void {
    this.selectHouse(this.northHouseForSector(sector));
  }

  southPlanetPosition(sign: SouthSignSector, index: number): Point {
    return {
      x: sign.x + 62 + ((index % 3) - 1) * 28,
      y: sign.y + 52 + Math.floor(index / 3) * 16,
    };
  }

  planetShortName(planet: PlanetPosition): string {
    const names: Record<PlanetPosition['name'], string> = {
      Sun: 'Sun', Moon: 'Mon', Mars: 'Mar', Mercury: 'Mer', Jupiter: 'Jup',
      Venus: 'Ven', Saturn: 'Sat', Rahu: 'Rah', Ketu: 'Ket',
    };
    return names[planet.name];
  }

  planetsFor(house: number): PlanetPosition[] {
    const source = this.division() === 'D1' ? this.chart().planets : this.chart().d9Planets;
    return source.filter((planet) => planet.house === house);
  }

  planetsForSign(signIndex: number): PlanetPosition[] {
    const source = this.division() === 'D1' ? this.chart().planets : this.chart().d9Planets;
    return source.filter((planet) => planet.signIndex === signIndex);
  }

  isSelectedSign(signIndex: number): boolean {
    const selectedHouse = this.selectedHouse();
    if (!selectedHouse) {
      return false;
    }
    const lagnaSign = this.division() === 'D1'
      ? this.chart().ascendant.signIndex
      : this.chart().d9Ascendant.signIndex;
    return signIndex === ((lagnaSign - 1 + selectedHouse - 1) % 12) + 1;
  }

  selectSign(signIndex: number): void {
    const lagnaSign = this.division() === 'D1'
      ? this.chart().ascendant.signIndex
      : this.chart().d9Ascendant.signIndex;
    this.selectHouse(((signIndex - lagnaSign + 12) % 12) + 1);
  }

  selectHouse(house: number): void {
    this.selectedHouse.set(house);
  }

  selectPlanet(planet: PlanetPosition): void {
    this.selectedPlanet.set(planet);
  }
}
