/**
 * ASCII Art Generator - 共享工具函数
 */
var ASCIIArt = ASCIIArt || {};

ASCIIArt.Utils = (function () {
    // 扩展 Unicode Block 字符集（从亮到暗）
    var BLOCK_CHARS_LIGHT = ' .:-=+*#%@';
    // Unicode Block 字符集（从亮到暗，密度递增）
    var BLOCK_CHARS_UNICODE = ' ░▒▓█';
    // 完整混合字符集
    var BLOCK_CHARS_FULL = ' .\'`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$';
    // 标准 ASCII 字符集
    var BLOCK_CHARS_STANDARD = '@%#*+=-:. ';

    var charSets = {
        standard: BLOCK_CHARS_STANDARD,
        unicode: BLOCK_CHARS_UNICODE,
        dense: BLOCK_CHARS_FULL,
        simple: BLOCK_CHARS_LIGHT
    };

    /**
     * 将灰度值 (0-255) 映射为字符
     * @param {number} brightness - 0(黑) 到 255(白)
     * @param {string} charSetName - 字符集名称
     * @returns {string}
     */
    function brightnessToChar(brightness, charSetName) {
        var chars = charSets[charSetName] || charSets.unicode;
        // 反转：亮像素用稀疏字符，暗像素用密集字符
        var index = Math.floor((255 - brightness) / 256 * chars.length);
        index = Math.min(index, chars.length - 1);
        return chars[index];
    }

    /**
     * 将 Canvas 内容转换为 ASCII 字符画
     * @param {HTMLCanvasElement} canvas
     * @param {Object} options
     * @param {number} options.width - 输出列数
     * @param {string} options.charSet - 字符集名称
     * @param {boolean} options.color - 是否保留颜色
     * @returns {string|Array} color模式返回对象数组[{char,r,g,b}]，否则返回字符串
     */
    function canvasToAscii(canvas, options) {
        var outputWidth = options.width || 80;
        var charSetName = options.charSet || 'unicode';
        var colorMode = options.color || false;

        var ctx = canvas.getContext('2d');
        var imgWidth = canvas.width;
        var imgHeight = canvas.height;

        // 字符宽高比约 2:1（等宽字体字符约为宽是高的一半）
        var ratio = imgWidth / imgHeight;
        var outputHeight = Math.round(outputWidth / ratio * 0.5);

        var scaleX = imgWidth / outputWidth;
        var scaleY = imgHeight / outputHeight;

        var imageData = ctx.getImageData(0, 0, imgWidth, imgHeight);
        var pixels = imageData.data;

        var result = [];

        for (var y = 0; y < outputHeight; y++) {
            var line = [];
            var lineStr = '';
            for (var x = 0; x < outputWidth; x++) {
                // 采样区域的平均值
                var startX = Math.floor(x * scaleX);
                var startY = Math.floor(y * scaleY);
                var endX = Math.floor((x + 1) * scaleX);
                var endY = Math.floor((y + 1) * scaleY);
                endX = Math.min(endX, imgWidth);
                endY = Math.min(endY, imgHeight);

                var totalR = 0, totalG = 0, totalB = 0, count = 0;
                for (var py = startY; py < endY; py++) {
                    for (var px = startX; px < endX; px++) {
                        var idx = (py * imgWidth + px) * 4;
                        totalR += pixels[idx];
                        totalG += pixels[idx + 1];
                        totalB += pixels[idx + 2];
                        count++;
                    }
                }

                var avgR = Math.round(totalR / count);
                var avgG = Math.round(totalG / count);
                var avgB = Math.round(totalB / count);
                var brightness = Math.round(0.299 * avgR + 0.587 * avgG + 0.114 * avgB);

                var ch = brightnessToChar(brightness, charSetName);
                if (colorMode) {
                    line.push({ char: ch, r: avgR, g: avgG, b: avgB });
                } else {
                    lineStr += ch;
                }
            }
            if (colorMode) {
                result.push(line);
            } else {
                result.push(lineStr);
            }
        }

        return colorMode ? result : result.join('\n');
    }

    /**
     * 将彩色 ASCII 结果渲染到 DOM 元素
     * @param {HTMLElement} element - 目标 pre 元素
     * @param {Array} colorData - canvasToAscii 返回的彩色数据
     */
    function renderColorAscii(element, colorData) {
        element.innerHTML = '';
        for (var y = 0; y < colorData.length; y++) {
            var lineSpan = document.createElement('span');
            for (var x = 0; x < colorData[y].length; x++) {
                var pixel = colorData[y][x];
                var chSpan = document.createElement('span');
                chSpan.style.color = 'rgb(' + pixel.r + ',' + pixel.g + ',' + pixel.b + ')';
                chSpan.textContent = pixel.char;
                lineSpan.appendChild(chSpan);
            }
            element.appendChild(lineSpan);
            element.appendChild(document.createTextNode('\n'));
        }
    }

    /**
     * 复制文本到剪贴板
     * @param {string} text
     * @returns {Promise}
     */
    function copyToClipboard(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text);
        }
        // 降级方案
        var textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        return Promise.resolve();
    }

    /**
     * 下载文本文件
     * @param {string} filename
     * @param {string} text
     */
    function downloadAsText(filename, text) {
        var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /**
     * 获取纯文本（从彩色或单色结果）
     * @param {string|Array} asciiData
     * @returns {string}
     */
    function toPlainText(asciiData) {
        if (typeof asciiData === 'string') {
            return asciiData;
        }
        return asciiData.map(function (line) {
            return line.map(function (p) { return p.char; }).join('');
        }).join('\n');
    }

    /**
     * 将 ASCII art 保存为 PNG 图片
     * @param {string} text - 纯文本 ASCII art
     * @param {Object} options
     * @param {number} options.fontSize - 字体大小（默认 14px）
     * @param {string} options.fontFamily - 字体族
     * @param {string} options.bgColor - 背景色
     * @param {string} options.textColor - 文字颜色
     */
    function saveAsImage(text, options) {
        options = options || {};
        var fontSize = options.fontSize || 14;
        var fontFamily = options.fontFamily || 'Consolas, Courier New, monospace';
        var bgColor = options.bgColor || '#000000';
        var textColor = options.textColor || '#00ff00';

        var lines = text.split('\n');
        var canvas = document.createElement('canvas');
        var ctx = canvas.getContext('2d');

        ctx.font = fontSize + 'px ' + fontFamily;
        var charWidth = ctx.measureText('M').width;
        var lineHeight = Math.ceil(fontSize * 1.2);

        var maxLineLen = 0;
        for (var i = 0; i < lines.length; i++) {
            if (lines[i].length > maxLineLen) maxLineLen = lines[i].length;
        }

        var padding = fontSize;
        canvas.width = Math.ceil(maxLineLen * charWidth) + padding * 2;
        canvas.height = lines.length * lineHeight + padding * 2;

        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = textColor;
        ctx.font = fontSize + 'px ' + fontFamily;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';

        for (var y = 0; y < lines.length; y++) {
            ctx.fillText(lines[y], padding, padding + y * lineHeight);
        }

        var link = document.createElement('a');
        link.download = 'ascii_art.png';
        link.href = canvas.toDataURL('image/png');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    return {
        brightnessToChar: brightnessToChar,
        canvasToAscii: canvasToAscii,
        renderColorAscii: renderColorAscii,
        copyToClipboard: copyToClipboard,
        downloadAsText: downloadAsText,
        saveAsImage: saveAsImage,
        toPlainText: toPlainText,
        charSets: charSets
    };
})();
