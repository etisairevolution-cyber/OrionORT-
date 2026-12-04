const fs = require("node:fs");
const path = require("node:path");

const packagePath = require.resolve("react-native-web/package.json");
const { version } = require(packagePath);
const supportedVersions = new Set(["0.21.2", "0.21.4"]);
if (!supportedVersions.has(version)) {
  throw new Error(
    `La patch touch è verificata per react-native-web 0.21.2 e 0.21.4, ma è installata la versione ${version}.`,
  );
}

const sourcePath = path.join(
  path.dirname(packagePath),
  "dist/modules/useResponderEvents/ResponderTouchHistoryStore.js",
);
const originalBlock = `        var touchBank = touchHistory.touchBank;\n        for (var i = 0; i < touchBank.length; i++) {\n          var touchTrackToCheck = touchBank[i];\n          if (touchTrackToCheck != null && touchTrackToCheck.touchActive) {\n            touchHistory.indexOfSingleActiveTouch = i;\n            break;\n          }\n        }`;
const recoveredBlock = `        var touchBank = touchHistory.touchBank;\n        var remainingTouch = nativeEvent.touches[0];\n        var remainingTouchIdentifier = getTouchIdentifier(remainingTouch);\n        var remainingTouchRecord = touchBank[remainingTouchIdentifier];\n        if (remainingTouchRecord == null || !remainingTouchRecord.touchActive) {\n          recordTouchStart(remainingTouch, touchHistory);\n        }\n        touchHistory.indexOfSingleActiveTouch = remainingTouchIdentifier;`;

let source = fs.readFileSync(sourcePath, "utf8");
if (source.includes(recoveredBlock)) {
  console.log("RN Web touch-history recovery already applied.");
  process.exit(0);
}
if (!source.includes(originalBlock)) {
  throw new Error(
    "Il sorgente ResponderTouchHistoryStore non corrisponde alla patch verificata; installazione interrotta per evitare una modifica errata.",
  );
}
source = source.replace(originalBlock, recoveredBlock);
fs.writeFileSync(sourcePath, source);
console.log("Applied RN Web single-active-touch recovery patch.");
