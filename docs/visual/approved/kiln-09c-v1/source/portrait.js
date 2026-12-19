var portraits = (function(exports) {
	Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
	// ../../src/pixels.ts
	const nativePixels = {
		screen: [960, 540],
		sidePanel: [280, 540],
		zone: [136, 540],
		icon: [16, 16],
		tile: [16, 16],
		walker: [32, 32],
		battle: [128, 128],
		portrait: [64, 64],
		impact: [96, 96],
		battlefield: [680, 540],
		location: [480, 270],
		launcher: [48, 48]
	};
	nativePixels.battlefield[0] / 2;
	nativePixels.battlefield[1] / 2;
	nativePixels.zone[0] / 2;
	const portraitPanelX = nativePixels.battlefield[0] + 18;
	function portraitBox(kind, x, y) {
		const inset = kind === "compact" ? 4 : 8;
		const [size] = nativePixels.portrait;
		const side = size + 2 * inset;
		if (!Number.isInteger(x) || !Number.isInteger(y)) throw Error("Use whole portrait coordinates");
		return {
			x,
			y,
			side,
			inset,
			left: x + inset,
			top: y + inset,
			size
		};
	}
	// ../../scripts/sprites/palette.ts
	const themes = {
		"Riverside-Plaza": {
			jewels: [4431766, 8973792],
			backing: [1651520, 1983312],
			primary: [
				1258305,
				1396823,
				1597801,
				3245441,
				7388076
			],
			secondary: [
				2302009,
				3157328,
				4275812,
				5855104,
				9405081
			],
			edge: [
				3680056,
				5849178,
				8413305,
				0xb18e87,
				0xdeaf8d
			]
		},
		"Windmill-Hills": {
			jewels: [7384405, 0xc7f595],
			backing: [1648681, 3360826],
			primary: [
				1519404,
				2115124,
				3169851,
				5867591,
				0x9eb966
			],
			secondary: [
				2500132,
				3357488,
				4804152,
				6842432,
				9733985
			],
			edge: [
				3679530,
				5849134,
				8478779,
				0xb18b52,
				0xdeaf66
			]
		},
		"Flooded-Belfry": {
			jewels: [5479907, 0xa6e2ff],
			backing: [1841977, 4208746],
			primary: [
				1451335,
				2309745,
				3429515,
				5208492,
				8960475
			],
			secondary: [
				2170427,
				2960725,
				4343152,
				6382482,
				9672123
			],
			edge: [
				3548736,
				4997222,
				7759504,
				0xaaa0b9,
				0xe0c6c9
			]
		},
		"Sunken-Kiln": {
			jewels: [0xf78333, 0xffd077],
			backing: [3151907, 6172725],
			primary: [
				4922661,
				7154465,
				9191718,
				0xb85d27,
				0xe99547
			],
			secondary: [
				3151922,
				4531258,
				5911109,
				7751514,
				0xa56962
			],
			edge: [
				3874862,
				6303803,
				9456451,
				0xb97252,
				0xe1986d
			]
		},
		"Ferry-Crossing": {
			jewels: [3061703, 0x99fff4],
			backing: [1058368, 2642289],
			primary: [
				472385,
				807516,
				419693,
				2529687,
				7591363
			],
			secondary: [
				1581623,
				2177110,
				2969715,
				4355738,
				8631492
			],
			edge: [
				2565437,
				3555941,
				4809348,
				6787239,
				0xb2d1d4
			]
		},
		"Ember-Foundry": {
			jewels: [0xf39085, 0xffe3ce],
			backing: [2628905, 5650752],
			primary: [
				4464683,
				6959656,
				8864557,
				0xb56937,
				0xe9a95b
			],
			secondary: [
				2236472,
				3485513,
				5455446,
				7819358,
				0xaf786d
			],
			edge: [
				3744562,
				5715008,
				8803139,
				0xb78056,
				0xe7aa75
			]
		},
		"Autumn-Weir": {
			jewels: [0xa4be66, 0xeff793],
			backing: [3545382, 6895412],
			primary: [
				4202790,
				7088419,
				9647906,
				0xc85a24,
				0xf0aa48
			],
			secondary: [
				1909796,
				2701614,
				3952949,
				6387782,
				0xa5b86d
			],
			edge: [
				3547954,
				4735796,
				6578495,
				9274192,
				0xd1bf8a
			]
		}
	};
	const actionColors = [
		1445408,
		1193017,
		2383974,
		4431766,
		6145206,
		8973792,
		0xe9ffe2
	];
	const statusColors = {
		healthy: actionColors[5],
		wounded: 0xffcc7a,
		defeated: 0xff9888,
		wealth: 0xffcc7a
	};
	function panelPalette(theme) {
		if (!Object.hasOwn(themes, theme)) throw Error("Missing portrait theme for " + theme);
		return themes[theme];
	}
	function cssColor(rgb) {
		return "#" + rgb.toString(16).padStart(6, "0");
	}
	// ../../scripts/sprites/portrait.ts
	const sourceGridOrigins = {
		Rowan: [34, 15],
		"design-02": [32, 14],
		"design-03": [34, 14],
		"design-04": [31, 14],
		"design-05": [31, 14],
		"design-06": [33, 14],
		"design-07": [34, 14],
		"design-08": [33, 14]
	};
	const enemyColors = [
		"#c85647",
		"#482439",
		"#5d2d3c"
	];
	function panelJewels(theme) {
		const [shadow, light] = panelPalette(theme).jewels;
		return [cssColor(shadow), cssColor(light)];
	}
	function portraitColors(theme, enemy = false) {
		const { jewels, backing } = panelPalette(theme);
		return enemy ? enemyColors : [
			cssColor(jewels[0]),
			cssColor(backing[0]),
			cssColor(backing[1])
		];
	}
	function detailBacking(theme) {
		return theme === "Riverside-Plaza" ? "#294356" : portraitColors(theme)[2];
	}
	function drawServicePortrait(ctx, identity, roster, theme) {
		const player = roster.get(identity.model);
		if (!player) throw Error("Missing player art for " + identity.model);
		const [sx, sy] = player.portraitOrigin;
		drawCompactPortrait(ctx, player.stance, 63, theme, {
			sx,
			sy
		});
	}
	const highlights = [
		"#160e20",
		"#582833",
		"#955039",
		"#c07a42",
		"#f4b756",
		"#ffdf87"
	];
	const shade = [
		"#160e20",
		"#422131",
		"#6a3842",
		"#97524a",
		"#c47959",
		"#e8a469"
	];
	const corners = [
		".00000",
		"045432",
		"031...",
		"032...",
		"031...",
		"02...."
	];
	function drawCompactPortrait(ctx, image, y, theme, { x = portraitPanelX, sx = 0, sy = 0, mirror = false, enemy = false } = {}) {
		const box = portraitBox("compact", x, y);
		const [line, dark, light] = portraitColors(theme, enemy);
		const side = box.side / 2;
		const unit = box.inset / 2;
		ctx.save();
		ctx.imageSmoothingEnabled = false;
		ctx.translate(x, y);
		const rect = (i, j, w, h, color) => {
			ctx.fillStyle = color;
			ctx.fillRect(i * unit, j * unit, w * unit, h * unit);
		};
		for (const [i, color] of ["#160e20", line].entries()) {
			const s = side - 2 * i;
			for (let j = 0; j < s; j++) {
				const cut = Math.max(0, 2 - Math.min(j, s - 1 - j));
				rect(i + cut, i + j, s - 2 * cut, 1, color);
			}
		}
		rect(2, 2, 32, 32, dark);
		for (let j = 0; j < 32; j++) rect(2, 2 + j, j < 9 ? 4 : j < 13 ? 8 : j < 15 ? 13 : j < 22 ? 24 : 32, 1, light);
		for (const [j, row] of corners.entries()) for (const [i, key] of [...row].entries()) {
			if (key === ".") continue;
			for (const col of [i, side - 1 - i]) {
				rect(col, j, 1, 1, highlights[Number(key)]);
				rect(col, side - 1 - j, 1, 1, shade[Number(key)]);
			}
		}
		if (mirror) {
			ctx.translate(box.side, 0);
			ctx.scale(-1, 1);
		}
		const { size, inset } = box;
		ctx.drawImage(image, sx, sy, size, size, inset, inset, size, size);
		ctx.restore();
	}
	exports.actionColors = actionColors;
	exports.cssColor = cssColor;
	exports.detailBacking = detailBacking;
	exports.drawCompactPortrait = drawCompactPortrait;
	exports.drawServicePortrait = drawServicePortrait;
	exports.panelJewels = panelJewels;
	exports.panelPalette = panelPalette;
	exports.portraitColors = portraitColors;
	exports.sourceGridOrigins = sourceGridOrigins;
	exports.statusColors = statusColors;
	return exports;
})({});

