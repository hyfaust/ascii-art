/**
 * ASCII Art Generator - LaTeX转ASCII模块
 */
var ASCIIArt = ASCIIArt || {};

ASCIIArt.LatexConverter = (function () {
    var renderContainer = null;
    var canvas = null;

    function init() {
        renderContainer = document.createElement('div');
        renderContainer.id = 'katex-render-container';
        renderContainer.style.cssText =
            'position:fixed;top:0;left:0;z-index:-1;pointer-events:none;' +
            'background:#fff;padding:20px;font-size:24px;color:#000;' +
            'min-width:200px;min-height:80px;';
        document.body.appendChild(renderContainer);

        canvas = document.createElement('canvas');
        canvas.style.display = 'none';
        document.body.appendChild(canvas);
    }

    function convert(latex, options) {
        return new Promise(function (resolve, reject) {
            if (typeof katex === 'undefined') {
                reject(new Error('KaTeX 未加载'));
                return;
            }

            try {
                katex.render(latex, renderContainer, {
                    throwOnError: false,
                    displayMode: true,
                    output: 'html'
                });
            } catch (e) {
                reject(new Error('LaTeX 语法错误: ' + e.message));
                return;
            }

            setTimeout(function () {
                if (typeof html2canvas === 'undefined') {
                    reject(new Error('html2canvas 未加载'));
                    return;
                }

                html2canvas(renderContainer, {
                    backgroundColor: '#ffffff',
                    scale: 2,
                    logging: false
                }).then(function (renderedCanvas) {
                    if (renderedCanvas.width === 0 || renderedCanvas.height === 0) {
                        reject(new Error('公式渲染结果为空，请检查 LaTeX 语法'));
                        return;
                    }

                    var pixelWidth = (options.width || 100) * 8;
                    var scale = pixelWidth / renderedCanvas.width;

                    canvas.width = Math.round(renderedCanvas.width * scale);
                    canvas.height = Math.round(renderedCanvas.height * scale);

                    var ctx = canvas.getContext('2d');
                    ctx.fillStyle = '#ffffff';
                    ctx.fillRect(0, 0, canvas.width, canvas.height);
                    ctx.drawImage(renderedCanvas, 0, 0, canvas.width, canvas.height);

                    var result = ASCIIArt.Utils.canvasToAscii(canvas, options);
                    resolve(result);
                }).catch(function (err) {
                    reject(new Error('渲染失败: ' + err.message));
                });
            }, 150);
        });
    }

    return {
        init: init,
        convert: convert
    };
})();
