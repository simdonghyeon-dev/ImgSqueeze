const dropZone = document.querySelector("#dropZone");
const fileInput = document.querySelector("#fileInput");
const selectedFileName = document.querySelector("#selectedFileName");
const qualityInput = document.querySelector("#qualityInput");
const qualityValue = document.querySelector("#qualityValue");
const maxWidthInput = document.querySelector("#maxWidthInput");
const formatSelect = document.querySelector("#formatSelect");
const compressButton = document.querySelector("#compressButton");
const downloadButton = document.querySelector("#downloadButton");
const statusBox = document.querySelector("#status");
const statusText = document.querySelector("#statusText");
const spinner = document.querySelector(".spinner");
const resultBody = document.querySelector("#resultBody");

let originalFile = null;
let compressedFile = null;
let downloadUrl = null;

const extensionByType = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/bmp": "bmp",
};

// 파일 크기를 KB/MB 단위로 보기 좋게 변환합니다.
function formatBytes(bytes) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function setStatus(message, type = "idle", loading = false) {
  statusText.textContent = message;
  spinner.hidden = !loading;
  statusBox.className = `status ${type === "error" ? "is-error" : ""} ${
    type === "success" ? "is-success" : ""
  }`;
}

function resetResult() {  
  compressedFile = null;
  downloadButton.disabled = true;

  if (downloadUrl) {
    URL.revokeObjectURL(downloadUrl);
    downloadUrl = null;
  }

  resultBody.innerHTML = `
    <tr class="empty-row">
      <td colspan="4">아직 압축 결과가 없습니다.</td>
    </tr>
  `;
}

function getOutputType(file) {
  return formatSelect.value === "original" ? file.type : formatSelect.value;
}

function buildOutputName(file, outputType) {
  const baseName = file.name.replace(/\.[^.]+$/, "");
  const extension = extensionByType[outputType] || "jpg";
  return `${baseName}-compressed.${extension}`;
}

function renderResult() {
  const savedBytes = originalFile.size - compressedFile.size;
  const reduction = Math.max(0, (savedBytes / originalFile.size) * 100);

  const rows = [
    ["압축 전", originalFile.name, formatBytes(originalFile.size), "-"],
    ["압축 후", compressedFile.name, formatBytes(compressedFile.size), `${reduction.toFixed(1)}%`],
  ];

  resultBody.replaceChildren(
    ...rows.map((row, rowIndex) => {
      const tr = document.createElement("tr");

      row.forEach((cell, cellIndex) => {
        const td = document.createElement("td");

        if (rowIndex === 1 && cellIndex === 3) {
          const reductionText = document.createElement("span");
          reductionText.className = "reduction";
          reductionText.textContent = cell;
          td.append(reductionText);
        } else {
          td.textContent = cell;
        }

        tr.append(td);
      });

      return tr;
    }),
  );
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("이미지를 읽을 수 없습니다."));
    };

    image.src = objectUrl;
  });
}

// CDN 라이브러리가 차단될 때도 서버 없이 Canvas로 압축/변환을 수행합니다.
async function compressWithCanvas(file, outputType, quality, maxWidth) {
  const image = await loadImage(file);
  const scale = maxWidth && image.width > maxWidth ? maxWidth / image.width : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));

  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("브라우저가 선택한 포맷 변환을 지원하지 않습니다."));
          return;
        }

        resolve(blob);
      },
      outputType,
      quality,
    );
  });
}

async function compressImage(file, outputType, quality, maxWidth) {
  if (typeof imageCompression === "function") {
    const originalSizeMB = file.size / 1024 / 1024;

    // 품질 슬라이더를 목표 용량과 인코딩 품질 양쪽에 반영합니다.
    const options = {
      maxSizeMB: Math.max(0.01, originalSizeMB * quality),
      initialQuality: quality,
      alwaysKeepResolution: !maxWidth,
      fileType: outputType,
      useWebWorker: true,
      onProgress: (progress) => {
        setStatus(`압축 중... ${Math.round(progress)}%`, "idle", true);
      },
    };

    if (maxWidth) {
      options.maxWidthOrHeight = maxWidth;
    }

    return imageCompression(file, options);
  }

  setStatus("CDN 라이브러리 로드가 지연되어 브라우저 기본 압축으로 처리 중입니다.", "idle", true);
  return compressWithCanvas(file, outputType, quality, maxWidth);
}

function handleFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    setStatus("이미지 파일만 업로드할 수 있습니다.", "error");
    return;
  }

  originalFile = file;
  selectedFileName.textContent = file.name;
  compressButton.disabled = false;
  resetResult();
  setStatus("옵션을 확인한 뒤 압축 시작 버튼을 눌러주세요.");
}

// 드롭존 클릭 및 키보드 접근성을 처리합니다.
dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    fileInput.click();
  }
});

fileInput.addEventListener("change", (event) => {
  handleFile(event.target.files[0]);
});

// 브라우저 기본 파일 열기 동작을 막고 드래그 상태를 시각적으로 보여줍니다.
["dragenter", "dragover"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add("is-dragging");
  });
});

["dragleave", "drop"].forEach((eventName) => {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove("is-dragging");
  });
});

dropZone.addEventListener("drop", (event) => {
  handleFile(event.dataTransfer.files[0]);
});

qualityInput.addEventListener("input", () => {
  qualityValue.textContent = Number(qualityInput.value).toFixed(1);
});

compressButton.addEventListener("click", async () => {
  if (!originalFile) return;

  compressButton.disabled = true;
  downloadButton.disabled = true;
  setStatus("압축 중... 0%", "idle", true);

  const outputType = getOutputType(originalFile);
  const maxWidth = Number(maxWidthInput.value);
  const quality = Number(qualityInput.value);

  try {
    const result = await compressImage(originalFile, outputType, quality, maxWidth);
    const outputName = buildOutputName(originalFile, outputType);
    compressedFile = new File([result], outputName, {
      type: outputType,
      lastModified: Date.now(),
    });

    downloadUrl = URL.createObjectURL(compressedFile);
    downloadButton.disabled = false;
    renderResult();
    setStatus("압축이 완료되었습니다. 다운로드할 수 있습니다.", "success");
  } catch (error) {
    setStatus(error.message || "압축 중 문제가 발생했습니다.", "error");
  } finally {
    compressButton.disabled = false;
    spinner.hidden = true;
  }
});

downloadButton.addEventListener("click", () => {
  if (!compressedFile || !downloadUrl) return;

  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = compressedFile.name;
  link.click();
});
