import SMB2 from "@marsaud/smb2";
import { getSmbConfig } from "@/app/lib/smb/config";

export function createSmbClient(): SMB2 {
    const config = getSmbConfig();

    return new SMB2({
        share: `\\\\${config.host}\\${config.share}`,
        port: config.port,
        domain: config.domain,
        username: config.username,
        password: config.password,
        packetConcurrency: 20,
        autoCloseTimeout: 1000,
    });
}