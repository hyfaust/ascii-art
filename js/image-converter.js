/**
 * ASCII Art Generator - 图片转ASCII模块
 */
var ASCIIArt = ASCIIArt || {};

ASCIIArt.ImageConverter = (function () {
    var canvas = null;
    var currentImage = null;

    function init() {
        canvas = document.createElement('canvas');
        canvas.style.display = 'none';
        document.body.appendChild(canvas);
    }

    /**
     * 加载图片文件
     * @param {File} file
     * @returns {Promise<HTMLImageElement>}
     */
    function loadImage(file) {
        return new Promise(function (resolve, reject) {
            var reader = new FileReader();
            reader.onload = function (e) {
                var img = new Image();
                img.onload = function () {
                    currentImage = img;
                    resolve(img);
                };
                img.onerror = reject;
                img.src = e.target.result;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    /**
     * 将当前图片绘制到 canvas
     * @param {number} maxWidth - 最大宽度（像素）
     */
    function drawToCanvas(maxWidth) {
        if (!currentImage) return;

        var scale = 1;
        if (currentImage.width > maxWidth) {
            scale = maxWidth / currentImage.width;
        }

        canvas.width = Math.round(currentImage.width * scale);
        canvas.height = Math.round(currentImage.height * scale);

        var ctx = canvas.getContext('2d');
        ctx.drawImage(currentImage, 0, 0, canvas.width, canvas.height);
    }

    /**
     * 执行图片转ASCII
     * @param {File} file - 图片文件
     * @param {Object} options
     * @param {number} options.width - 输出列数
     * @param {string} options.charSet - 字符集
     * @param {boolean} options.color - 是否彩色
     * @returns {Promise<string|Array>}
     */
    function convert(file, options) {
        return loadImage(file).then(function () {
            // 将输出列数映射到合理的像素宽度
            var pixelWidth = (options.width || 80) * 8;
            drawToCanvas(pixelWidth);
            return ASCIIArt.Utils.canvasToAscii(canvas, options);
        });
    }

    return {
        init: init,
        convert: convert
    };
})();
