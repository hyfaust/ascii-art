/**
 * ASCII Art Generator - 主应用逻辑
 */
var ASCIIArt = ASCIIArt || {};

ASCIIArt.App = (function () {
    var currentTab = 'image';
    var currentResult = null; // 当前结果（字符串或数组）

    function init() {
        checkLibraries();

        ASCIIArt.ImageConverter.init();
        ASCIIArt.LatexConverter.init();

        bindTabEvents();
        bindImageEvents();
        bindTextEvents();
        bindLatexEvents();
        bindOutputActions();

        populateFontSelect();
        switchTab('image');
    }

    function checkLibraries() {
        if (window.location.protocol === 'file:') {
            showToast('⚠️ 检测到 file:// 协议，figlet.js 字体加载可能失败。建议使用本地服务器访问（如 http://localhost:8080）', 8000);
        }
        var libs = [
            { name: 'figlet.js', check: function () { return typeof figlet !== 'undefined'; } },
            { name: 'KaTeX', check: function () { return typeof katex !== 'undefined'; } },
            { name: 'html2canvas', check: function () { return typeof html2canvas !== 'undefined'; } }
        ];
        var failed = [];
        libs.forEach(function (lib) {
            if (!lib.check()) failed.push(lib.name);
        });
        if (failed.length > 0) {
            showToast('⚠️ 以下库加载失败: ' + failed.join(', ') + '。请检查网络连接。', 6000);
        }
    }

    // ========== Tab 切换 ==========

    function bindTabEvents() {
        var tabs = document.querySelectorAll('.tab-btn');
        for (var i = 0; i < tabs.length; i++) {
            tabs[i].addEventListener('click', function () {
                switchTab(this.getAttribute('data-tab'));
            });
        }
    }

    function switchTab(tabName) {
        currentTab = tabName;
        // 更新 tab 按钮状态
        var tabs = document.querySelectorAll('.tab-btn');
        for (var i = 0; i < tabs.length; i++) {
            tabs[i].classList.toggle('active', tabs[i].getAttribute('data-tab') === tabName);
        }
        // 显示对应的面板
        var panels = document.querySelectorAll('.tab-panel');
        for (var i = 0; i < panels.length; i++) {
            panels[i].classList.toggle('active', panels[i].id === 'panel-' + tabName);
        }
        // 清空输出
        clearOutput();
    }

    // ========== 图片转ASCII ==========

    function bindImageEvents() {
        var fileInput = document.getElementById('image-file');
        var uploadArea = document.getElementById('image-upload-area');
        var convertBtn = document.getElementById('image-convert');
        var preview = document.getElementById('image-preview');

        // 拖拽上传
        uploadArea.addEventListener('dragover', function (e) {
            e.preventDefault();
            uploadArea.classList.add('drag-over');
        });
        uploadArea.addEventListener('dragleave', function () {
            uploadArea.classList.remove('drag-over');
        });
        uploadArea.addEventListener('drop', function (e) {
            e.preventDefault();
            uploadArea.classList.remove('drag-over');
            var files = e.dataTransfer.files;
            if (files.length > 0 && files[0].type.startsWith('image/')) {
                fileInput.files = files;
                showImagePreview(files[0]);
            }
        });

        // 点击上传
        uploadArea.addEventListener('click', function () {
            fileInput.click();
        });

        fileInput.addEventListener('change', function () {
            if (this.files.length > 0) {
                showImagePreview(this.files[0]);
            }
        });

        // 转换按钮
        convertBtn.addEventListener('click', function () {
            if (!fileInput.files.length) {
                showToast('请先上传图片');
                return;
            }
            doImageConvert(fileInput.files[0]);
        });
    }

    function showImagePreview(file) {
        var preview = document.getElementById('image-preview');
        var reader = new FileReader();
        reader.onload = function (e) {
            preview.src = e.target.result;
            preview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }

    function doImageConvert(file) {
        var width = parseInt(document.getElementById('image-width').value, 10) || 80;
        var charSet = document.getElementById('image-charset').value;
        var color = document.getElementById('image-color').checked;

        showLoading(true);
        ASCIIArt.ImageConverter.convert(file, {
            width: width,
            charSet: charSet,
            color: color
        }).then(function (result) {
            currentResult = result;
            displayResult(result, color);
        }).catch(function (err) {
            showToast('转换失败: ' + err.message);
        }).then(function () {
            showLoading(false);
        });
    }

    // ========== 文字转ASCII ==========

    function bindTextEvents() {
        var convertBtn = document.getElementById('text-convert');
        convertBtn.addEventListener('click', function () {
            var text = document.getElementById('text-input').value.trim();
            if (!text) {
                showToast('请输入文字');
                return;
            }
            doTextConvert(text);
        });
    }

    function populateFontSelect() {
        var select = document.getElementById('text-font');
        var fonts = ASCIIArt.TextConverter.getAvailableFonts();
        fonts.forEach(function (font) {
            var opt = document.createElement('option');
            opt.value = font;
            opt.textContent = font;
            select.appendChild(opt);
        });
    }

    function doTextConvert(text) {
        var font = document.getElementById('text-font').value;
        var canvasFont = document.getElementById('text-canvas-font').value;
        var charSet = document.getElementById('text-charset').value;
        var width = parseInt(document.getElementById('text-width').value, 10) || 100;

        showLoading(true);
        ASCIIArt.TextConverter.convert(text, {
            font: font,
            canvasFont: canvasFont,
            charSet: charSet,
            width: width
        }).then(function (result) {
            currentResult = result;
            displayResult(result, false);
        }).catch(function (err) {
            showToast('转换失败: ' + err.message);
        }).then(function () {
            showLoading(false);
        });
    }

    // ========== LaTeX 转ASCII ==========

    function bindLatexEvents() {
        var convertBtn = document.getElementById('latex-convert');
        var previewBtn = document.getElementById('latex-preview-btn');

        convertBtn.addEventListener('click', function () {
            var latex = document.getElementById('latex-input').value.trim();
            if (!latex) {
                showToast('请输入 LaTeX 公式');
                return;
            }
            doLatexConvert(latex);
        });

        previewBtn.addEventListener('click', function () {
            var latex = document.getElementById('latex-input').value.trim();
            if (!latex) return;
            var previewEl = document.getElementById('latex-preview');
            try {
                katex.render(latex, previewEl, {
                    throwOnError: false,
                    displayMode: true
                });
                previewEl.style.display = 'block';
            } catch (e) {
                previewEl.textContent = '预览失败: ' + e.message;
                previewEl.style.display = 'block';
            }
        });
    }

    function doLatexConvert(latex) {
        var width = parseInt(document.getElementById('latex-width').value, 10) || 100;
        var charSet = document.getElementById('latex-charset').value;
        var color = document.getElementById('latex-color').checked;

        showLoading(true);
        ASCIIArt.LatexConverter.convert(latex, {
            width: width,
            charSet: charSet,
            color: color
        }).then(function (result) {
            currentResult = result;
            displayResult(result, color);
        }).catch(function (err) {
            showToast('转换失败: ' + err.message);
        }).then(function () {
            showLoading(false);
        });
    }

    // ========== 输出与操作 ==========

    function bindOutputActions() {
        document.getElementById('btn-copy').addEventListener('click', function () {
            if (!currentResult) {
                showToast('没有可复制的内容');
                return;
            }
            var text = ASCIIArt.Utils.toPlainText(currentResult);
            ASCIIArt.Utils.copyToClipboard(text).then(function () {
                showToast('已复制到剪贴板');
            });
        });

        document.getElementById('btn-download').addEventListener('click', function () {
            if (!currentResult) {
                showToast('没有可下载的内容');
                return;
            }
            var text = ASCIIArt.Utils.toPlainText(currentResult);
            ASCIIArt.Utils.downloadAsText('ascii_art.txt', text);
        });

        document.getElementById('btn-save-image').addEventListener('click', function () {
            if (!currentResult) {
                showToast('没有可保存的内容');
                return;
            }
            var text = ASCIIArt.Utils.toPlainText(currentResult);
            ASCIIArt.Utils.saveAsImage(text);
            showToast('图片已保存');
        });
    }

    function displayResult(data, colorMode) {
        var output = document.getElementById('output-content');
        if (colorMode && Array.isArray(data)) {
            ASCIIArt.Utils.renderColorAscii(output, data);
        } else {
            output.textContent = typeof data === 'string' ? data : ASCIIArt.Utils.toPlainText(data);
        }
        document.getElementById('output-section').style.display = 'block';
    }

    function clearOutput() {
        currentResult = null;
        var output = document.getElementById('output-content');
        output.textContent = '';
        output.innerHTML = '';
        document.getElementById('output-section').style.display = 'none';
    }

    function showLoading(show) {
        var overlay = document.getElementById('loading-overlay');
        overlay.style.display = show ? 'flex' : 'none';
    }

    function showToast(message, duration) {
        var toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(function () {
            toast.classList.remove('show');
        }, duration || 2500);
    }

    return {
        init: init
    };
})();

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function () {
    ASCIIArt.App.init();
});
