import * as changeCase from "change-case";
import * as path from "path";
import * as packagejson from "../package.json";
import { Entity } from "./models/Entity";

/**
 * Sanitizes text to prevent log forging attacks by removing/escaping
 * newlines and control characters that could be used to inject false log entries.
 */
function sanitizeLogText(text: string): string {
    if (typeof text !== "string") {
        return String(text);
    }
    // Replace newline characters with their escaped representations
    // and remove other control characters (ASCII 0-31 except tab)
    return text
        .replace(/\r\n/g, "\\r\\n")
        .replace(/\n/g, "\\n")
        .replace(/\r/g, "\\r")
        .replace(/[\x00-\x08\x0B-\x0C\x0E-\x1F\x7F]/g, "");
}

export function LogError(
    errText: string,
    isABug = true,
    passedError?: string | ErrorConstructor
): void {
    let errObject = passedError;
    const sanitizedErrText = sanitizeLogText(errText);
    console.error(sanitizedErrText);
    console.error(`Error occurred in typeorm-model-generator.`);
    console.error(`${packageVersion()}  node@${process.version}`);
    console.error(
        `If you think this is a bug please open an issue including this log on ${packagejson.bugs.url}`
    );
    if (isABug && !passedError) {
        errObject = new Error().stack;
    }
    if (errObject) {
        console.error(errObject);
    }
}
export function packageVersion(): string {
    return `${packagejson.name}@${packagejson.version}`;
}
export function findNameForNewField(
    _fieldName: string,
    entity: Entity,
    columnOldName = ""
): string {
    let fieldName = _fieldName;
    const validNameCondition = () =>
        (entity.columns.every(
            (v) =>
                changeCase.camelCase(v.tscName) !==
                changeCase.camelCase(fieldName)
        ) &&
            entity.relations.every(
                (v) =>
                    changeCase.camelCase(v.fieldName) !==
                    changeCase.camelCase(fieldName)
            ) &&
            entity.relationIds.every(
                (v) =>
                    changeCase.camelCase(v.fieldName) !==
                    changeCase.camelCase(fieldName)
            )) ||
        (columnOldName &&
            changeCase.camelCase(columnOldName) ===
                changeCase.camelCase(fieldName));
    if (!validNameCondition()) {
        fieldName += "_";
        for (
            let i = 2;
            i <= entity.columns.length + entity.relations.length;
            i++
        ) {
            fieldName =
                fieldName.substring(0, fieldName.length - i.toString().length) +
                i.toString();
            if (validNameCondition()) {
                break;
            }
        }
    }
    return fieldName;
}

export function requireLocalFile(fileName: string): any {
    try {
        // eslint-disable-next-line global-require, import/no-dynamic-require, @typescript-eslint/no-var-requires
        return require(fileName);
    } catch (err) {
        if (!path.isAbsolute(fileName)) {
            // eslint-disable-next-line global-require, import/no-dynamic-require, @typescript-eslint/no-var-requires
            return require(path.resolve(process.cwd(), fileName));
        }
        throw err;
    }
}
export function assertUnreachable(x: never): never {
    throw new Error("Didn't expect to get here");
}
