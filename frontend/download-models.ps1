$modelsUrl = "https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/"
$modelsDir = ".\public\models"

if (!(Test-Path -Path $modelsDir)) {
    New-Item -ItemType Directory -Path $modelsDir
}

$files = @(
    "tiny_face_detector_model-weights_manifest.json",
    "tiny_face_detector_model-shard1",
    "face_landmark_68_model-weights_manifest.json",
    "face_landmark_68_model-shard1",
    "face_recognition_model-weights_manifest.json",
    "face_recognition_model-shard1",
    "face_recognition_model-shard2"
)

foreach ($file in $files) {
    $url = $modelsUrl + $file
    $outPath = Join-Path -Path $modelsDir -ChildPath $file
    Write-Host "Downloading $file..."
    Invoke-WebRequest -Uri $url -OutFile $outPath
}

Write-Host "All models downloaded successfully!"
