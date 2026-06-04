/**
 * ASCII Art Generator - 文字转ASCII模块
 *   ASCII文字 → figlet.js 艺术字
 *   非ASCII文字（中文等）→ Canvas渲染 → 像素转ASCII
 */
var ASCIIArt = ASCIIArt || {};

ASCIIArt.TextConverter = (function () {
    var FONT_CDN_BASE = 'https://cdn.jsdelivr.net/npm/figlet@1.8.0/fonts';
    var figletReady = false;
    var canvas = null;

    var DEFAULT_FONTS = [
        'Standard', 'Big', 'Slant', 'Small', 'Banner',
        'Block', 'Bubble', 'Digital', 'Ivrit', 'Lean'
    ];

    var CANVAS_FONTS = [
        { label: '微软雅黑', value: 'Microsoft YaHei' },
        { label: '宋体', value: 'SimSun' },
        { label: '黑体', value: 'SimHei' },
        { label: '楷体', value: 'KaiTi' },
        { label: 'Arial', value: 'Arial' },
        { label: 'Georgia', value: 'Georgia' }
    ];

    function ensureFiglet() {
        if (!figletReady && typeof figlet !== 'undefined') {
            figlet.defaults({ fontPath: FONT_CDN_BASE });
            figletReady = true;
        }
    }

    function ensureCanvas() {
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.style.display = 'none';
            document.body.appendChild(canvas);
        }
    }

    function hasNonAscii(str) {
        for (var i = 0; i < str.length; i++) {
            if (str.charCodeAt(i) > 126) return true;
        }
        return false;
    }

    /**
     * figlet.js 渲染（仅 ASCII 字符）
     */
    function convertWithFiglet(text, options) {
        var fontName = options.font || 'Standard';
        return new Promise(function (resolve, reject) {
            if (typeof figlet === 'undefined') {
                reject(new Error('figlet.js 未加载，请检查网络连接'));
                return;
            }
            ensureFiglet();
            figlet(text, {
                font: fontName,
                horizontalLayout: 'default',
                verticalLayout: 'default'
            }, function (err, result) {
                if (err) {
                    reject(new Error('字体 "' + fontName + '" 加载失败: ' + (err.message || err)));
                } else {
                    resolve(result);
                }
            });
        });
    }

    /**
     * Canvas 渲染（支持任意文字包括中文）
     */
    function convertWithCanvas(text, options) {
        return new Promise(function (resolve, reject) {
            try {
                ensureCanvas();
                var charSetName = options.charSet || 'standard';
                var fontFamily = options.canvasFont || 'Microsoft YaHei';
                var outputWidth = options.width || 100;
                var fontSize = 48;

                // 测量文字尺寸
                var ctx = canvas.getContext('2d');
                ctx.font = fontSize + 'px "' + fontFamily + '", sans-serif';
                var lines = text.split('\n');
                var maxLineWidth = 0;
                lines.forEach(function (line) {
                    var m = ctx.measureText(line);
                    if (m.width > maxLineWidth) maxLineWidth = m.width;
                });

                var lineHeight = fontSize * 1.2;
                var totalHeight = lines.length * lineHeight;
                var padding = fontSize;

                // 绘制文字到 canvas
                canvas.width = Math.ceil(maxLineWidth + padding * 2);
                canvas.height = Math.ceil(totalHeight + padding * 2);

                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.fillStyle = '#000000';
                ctx.font = fontSize + 'px "' + fontFamily + '", sans-serif';
                ctx.textBaseline = 'top';
                ctx.textAlign = 'left';

                lines.forEach(function (line, i) {
                    ctx.fillText(line, padding, padding + i * lineHeight);
                });

                var result = ASCIIArt.Utils.canvasToAscii(canvas, {
                    width: outputWidth,
                    charSet: charSetName,
                    color: options.color || false
                });
                resolve(result);
            } catch (e) {
                reject(new Error('Canvas 文字渲染失败: ' + e.message));
            }
        });
    }

    /**
     * 执行文字转ASCII（自动选择渲染方式）
     */
    function convert(text, options) {
        if (hasNonAscii(text)) {
            return convertWithCanvas(text, options);
        }
        return convertWithFiglet(text, options);
    }

    function getAvailableFonts() {
        return DEFAULT_FONTS;
    }

    function getCanvasFonts() {
        return CANVAS_FONTS;
    }

    return {
        convert: convert,
        getAvailableFonts: getAvailableFonts,
        getCanvasFonts: getCanvasFonts,
        hasNonAscii: hasNonAscii
    };
})();
