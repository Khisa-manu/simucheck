import { BatteryReport, DeviceProfile, InfoField, SecurityCheckItem } from '../types/inspection';

interface NavigatorExtended extends Navigator {
  deviceMemory?: number;
  getBattery?: () => Promise<{
    level: number;
    charging: boolean;
    chargingTime: number;
    dischargingTime: number;
  }>;
  userAgentData?: {
    platform?: string;
    brands?: Array<{ brand: string; version: string }>;
    mobile?: boolean;
    getHighEntropyValues?: (hints: string[]) => Promise<{
      architecture?: string;
      bitness?: string;
      model?: string;
      platform?: string;
      platformVersion?: string;
    }>;
  };
}

function parseBasicDeviceFromUA(ua: string): {
  brand: string;
  model: string;
  osVersion: string;
} {
  let brand = 'Not exposed by browser';
  let model = 'Not exposed by browser';
  let osVersion = 'Not exposed by browser';

  const androidMatch = ua.match(/Android\s+([\d.]+)/i);
  if (androidMatch) {
    osVersion = `Android ${androidMatch[1]}`;
  } else if (/iPhone|iPad/i.test(ua)) {
    const iosMatch = ua.match(/OS\s+([\d_]+)/i);
    osVersion = iosMatch ? `iOS ${iosMatch[1].replace(/_/g, '.')}` : 'iOS';
    brand = 'Apple';
  } else if (/Windows/i.test(ua)) {
    osVersion = 'Windows (Desktop preview)';
  } else if (/Mac OS X/i.test(ua)) {
    osVersion = 'macOS (Desktop preview)';
  } else if (/Linux/i.test(ua)) {
    osVersion = 'Linux (Desktop preview)';
  }

  const androidModelMatch = ua.match(/Android\s+[\d.]+;\s*([^;)]+)\s*(?:Build\/|\))/i);
  if (androidModelMatch && androidModelMatch[1]) {
    const raw = androidModelMatch[1].trim();
    if (raw && raw !== 'K') {
      model = raw;
      const firstToken = raw.split(/\s+/)[0];
      if (firstToken.length >= 2) brand = firstToken;
    }
  }

  if (/Samsung|SM-/i.test(ua)) brand = 'Samsung';
  else if (/TECNO/i.test(ua)) brand = 'TECNO';
  else if (/Infinix/i.test(ua)) brand = 'Infinix';
  else if (/itel/i.test(ua)) brand = 'itel';
  else if (/Redmi|Xiaomi|POCO/i.test(ua)) brand = 'Xiaomi';
  else if (/OPPO/i.test(ua)) brand = 'OPPO';
  else if (/vivo/i.test(ua)) brand = 'vivo';
  else if (/Pixel/i.test(ua)) brand = 'Google';
  else if (/Nokia/i.test(ua)) brand = 'Nokia';

  return { brand, model, osVersion };
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Not available';
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(0)} MB`;
}

export async function collectDeviceProfile(overrides?: {
  manufacturer?: string;
  model?: string;
  androidVersion?: string;
  storageClaimed?: string;
  ramClaimed?: string;
}): Promise<DeviceProfile> {
  const nav = navigator as NavigatorExtended;
  const ua = navigator.userAgent || '';
  const parsed = parseBasicDeviceFromUA(ua);

  let highEntropyModel = '';
  let highEntropyArch = '';
  let highEntropyPlatformVersion = '';

  if (nav.userAgentData?.getHighEntropyValues) {
    try {
      const hev = await nav.userAgentData.getHighEntropyValues([
        'architecture',
        'bitness',
        'model',
        'platform',
        'platformVersion',
      ]);
      if (hev.model) highEntropyModel = hev.model;
      if (hev.architecture) {
        highEntropyArch = hev.bitness ? `${hev.architecture} (${hev.bitness}-bit)` : hev.architecture;
      }
      if (hev.platformVersion) highEntropyPlatformVersion = hev.platformVersion;
    } catch {
      // Browser declined high-entropy hints; keep fallback honestly.
    }
  }

  let batteryStatus = 'Not available on this device/browser';
  let chargingStatus = 'Not available on this device/browser';
  if (typeof nav.getBattery === 'function') {
    try {
      const b = await nav.getBattery();
      batteryStatus = `${Math.round(b.level * 100)}%`;
      chargingStatus = b.charging ? 'Charging' : 'On battery (discharging)';
    } catch {
      batteryStatus = 'Not available (permission or browser limit)';
    }
  }

  let storageTotal = 'Not available (use native Android app)';
  let storageAvailable = 'Not available (use native Android app)';
  if (navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      if (est.quota) {
        storageTotal = `${formatBytes(est.quota)} (browser quota only)`;
      }
      if (est.quota && est.usage !== undefined) {
        storageAvailable = `${formatBytes(Math.max(0, est.quota - est.usage))} (browser quota free)`;
      }
    } catch {
      // Keep honest fallback.
    }
  }

  const manufacturer = overrides?.manufacturer?.trim() || parsed.brand;
  const brand = overrides?.manufacturer?.trim() || parsed.brand;
  const model = overrides?.model?.trim() || highEntropyModel || parsed.model;
  const androidVersion =
    overrides?.androidVersion?.trim() ||
    (parsed.osVersion.startsWith('Android') && highEntropyPlatformVersion
      ? `Android ${highEntropyPlatformVersion}`
      : parsed.osVersion);
  const ramTotal =
    overrides?.ramClaimed?.trim() ||
    (nav.deviceMemory ? `~${nav.deviceMemory} GB (system-reported cap)` : 'Not exposed by browser');
  const ramAvailable = 'Requires native Android ActivityManager';
  const resolvedStorageTotal = overrides?.storageClaimed?.trim() || storageTotal;
  const processor = navigator.hardwareConcurrency
    ? `${navigator.hardwareConcurrency} logical CPU cores`
    : 'Not exposed by browser';
  const screenResolution = `${window.screen.width} × ${window.screen.height} CSS px (${Math.round(
    window.screen.width * window.devicePixelRatio
  )} × ${Math.round(window.screen.height * window.devicePixelRatio)} physical est.)`;
  const screenDensity = `${window.devicePixelRatio.toFixed(2)}× pixel ratio`;
  const architecture = highEntropyArch || 'Requires native Android Build.SUPPORTED_ABIS';
  const apiLevel = parsed.osVersion.startsWith('Android')
    ? 'Requires native Android Build.VERSION.SDK_INT'
    : 'Not applicable in browser preview';
  const securityPatch = 'Requires native Android Build.VERSION.SECURITY_PATCH';
  const batteryTemperature = 'Not exposed to web browsers (available on Android)';

  const fields: InfoField[] = [
    {
      label: 'Manufacturer / Brand',
      value: manufacturer,
      source: overrides?.manufacturer?.trim() ? 'User-entered' : parsed.brand.includes('Not exposed') ? 'Not available' : 'System-reported',
      note: 'Confirm on the phone box and in Settings → About phone.',
    },
    {
      label: 'Model name / number',
      value: model,
      source: overrides?.model?.trim() ? 'User-entered' : model.includes('Not exposed') ? 'Not available' : 'System-reported',
      note: 'System-reported models can be altered on tampered firmware.',
    },
    {
      label: 'OS / Android version',
      value: androidVersion,
      source: overrides?.androidVersion?.trim() ? 'User-entered' : 'System-reported',
    },
    {
      label: 'Android API level',
      value: apiLevel,
      source: 'Not available',
      note: 'Read directly by the Kotlin app via Build.VERSION.SDK_INT.',
    },
    {
      label: 'Security patch level',
      value: securityPatch,
      source: 'Not available',
      note: 'Check Settings → Security on the device or run the native Android build.',
    },
    {
      label: 'Processor info',
      value: processor,
      source: navigator.hardwareConcurrency ? 'System-reported' : 'Not available',
      note: 'Exact chipset model requires native Android APIs or a reference database.',
    },
    {
      label: 'Total RAM',
      value: ramTotal,
      source: overrides?.ramClaimed?.trim() ? 'User-entered' : nav.deviceMemory ? 'System-reported' : 'Not available',
      note: 'Browser APIs cap memory reporting; system-reported values are not proof of genuine RAM.',
    },
    {
      label: 'Available RAM',
      value: ramAvailable,
      source: 'Not available',
    },
    {
      label: 'Internal storage',
      value: resolvedStorageTotal,
      source: overrides?.storageClaimed?.trim() ? 'User-entered' : storageTotal.includes('Not available') ? 'Not available' : 'Device API',
      note: 'Check Settings → Storage directly on the device for total physical capacity.',
    },
    {
      label: 'Available storage',
      value: storageAvailable,
      source: storageAvailable.includes('Not available') ? 'Not available' : 'Device API',
    },
    {
      label: 'Screen resolution',
      value: screenResolution,
      source: 'Device API',
    },
    {
      label: 'Screen density',
      value: screenDensity,
      source: 'Device API',
    },
    {
      label: 'Battery status',
      value: batteryStatus,
      source: batteryStatus.includes('Not available') ? 'Not available' : 'Device API',
    },
    {
      label: 'Charging status',
      value: chargingStatus,
      source: chargingStatus.includes('Not available') ? 'Not available' : 'Device API',
    },
    {
      label: 'Battery temperature',
      value: batteryTemperature,
      source: 'Not available',
    },
    {
      label: 'Device architecture',
      value: architecture,
      source: highEntropyArch ? 'System-reported' : 'Not available',
    },
  ];

  return {
    manufacturer,
    brand,
    model,
    androidVersion,
    apiLevel,
    securityPatch,
    processor,
    ramTotal,
    ramAvailable,
    storageTotal: resolvedStorageTotal,
    storageAvailable,
    screenResolution,
    screenDensity,
    architecture,
    batteryStatus,
    batteryTemperature,
    chargingStatus,
    fields,
    collectedAt: new Date().toISOString(),
  };
}

export async function collectBatteryReport(): Promise<BatteryReport> {
  const nav = navigator as NavigatorExtended;
  let percentage = 'Not available on this device/browser';
  let chargingState = 'Not available on this device/browser';
  const warnings: string[] = [];

  if (typeof nav.getBattery === 'function') {
    try {
      const b = await nav.getBattery();
      const pct = Math.round(b.level * 100);
      percentage = `${pct}%`;
      chargingState = b.charging ? 'Charging' : 'Not charging (discharging)';
      if (pct < 20 && !b.charging) {
        warnings.push('Battery level is below 20%. Charge the device before extended display or camera tests.');
      }
    } catch {
      percentage = 'Not available (API blocked)';
    }
  } else {
    warnings.push(
      'Direct battery level, temperature, and voltage cannot be read by this browser. Use the native Android app for live BatteryManager readings.'
    );
  }

  let storageUsage = 'Not available';
  if (navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      if (est.quota && est.usage !== undefined) {
        const pct = Math.round((est.usage / est.quota) * 100);
        storageUsage = `${formatBytes(est.usage)} of ${formatBytes(est.quota)} browser quota (${pct}%)`;
      }
    } catch {
      // keep fallback
    }
  }

  const availableMemory = nav.deviceMemory
    ? `~${nav.deviceMemory} GB reported cap (exact free RAM requires Android ActivityManager)`
    : 'Not available on this device/browser';

  const cpuInfo = navigator.hardwareConcurrency
    ? `${navigator.hardwareConcurrency} logical cores reported`
    : 'Not available on this device/browser';

  return {
    percentage,
    chargingState,
    temperature: 'Not available on this device',
    voltage: 'Not available on this device',
    technology: 'Not available on this device',
    health: 'Not available on this device',
    cycleCount: 'Not available on this device',
    availableMemory,
    storageUsage,
    cpuInfo,
    thermalStatus: 'Not available on this device',
    warnings,
    checkedAt: new Date().toISOString(),
  };
}

export function runSecurityChecks(manualConfirmations: {
  developerOptions?: 'Off' | 'On' | 'Not checked';
  usbDebugging?: 'Off' | 'On' | 'Not checked';
  deviceAdminObserved?: 'None seen' | 'Found' | 'Not checked';
  playProtectCertified?: 'Certified' | 'Uncertified' | 'Not checked';
}): SecurityCheckItem[] {
  const isSecureContext = window.isSecureContext;
  const checks: SecurityCheckItem[] = [
    {
      id: 'root-access',
      title: 'Root access indicators',
      status: 'Not Tested',
      value: 'Requires native Android inspection',
      explanation:
        'Web browsers cannot read Android system binaries (/system/bin/su) or bootloader state. Run the native Android Kotlin build for basic root indicators.',
      source: 'Not available',
    },
    {
      id: 'system-mod',
      title: 'Possible system modifications / Custom ROM',
      status: 'Not Tested',
      value: 'Requires native Android Build.TAGS check',
      explanation:
        'Checks for test-keys or custom build tags are only accessible inside a native Android app and are still only indicators, not proof.',
      source: 'Not available',
    },
    {
      id: 'dev-options',
      title: 'Developer options status',
      status:
        manualConfirmations.developerOptions === 'Off'
          ? 'Passed'
          : manualConfirmations.developerOptions === 'On'
          ? 'Warning'
          : 'Not Tested',
      value: manualConfirmations.developerOptions ?? 'Not checked',
      explanation:
        manualConfirmations.developerOptions === 'On'
          ? 'Developer options are enabled. This is common for developers, but buyers should confirm why it was turned on and reset the phone if purchasing.'
          : 'Check Settings → System → Developer options on the phone. If you do not see it, it is usually off.',
      source: manualConfirmations.developerOptions && manualConfirmations.developerOptions !== 'Not checked' ? 'User-entered' : 'Not available',
    },
    {
      id: 'usb-debugging',
      title: 'USB debugging status',
      status:
        manualConfirmations.usbDebugging === 'Off'
          ? 'Passed'
          : manualConfirmations.usbDebugging === 'On'
          ? 'Warning'
          : 'Not Tested',
      value: manualConfirmations.usbDebugging ?? 'Not checked',
      explanation:
        manualConfirmations.usbDebugging === 'On'
          ? 'USB debugging allows a connected computer to control parts of the phone. Turn it off unless actively developing.'
          : 'Confirm inside Developer options that USB debugging is disabled before everyday use.',
      source: manualConfirmations.usbDebugging && manualConfirmations.usbDebugging !== 'Not checked' ? 'User-entered' : 'Not available',
    },
    {
      id: 'device-management',
      title: 'Device management / MDM / financing app check',
      status:
        manualConfirmations.deviceAdminObserved === 'None seen'
          ? 'Passed'
          : manualConfirmations.deviceAdminObserved === 'Found'
          ? 'Warning'
          : 'Not Tested',
      value: manualConfirmations.deviceAdminObserved ?? 'Not checked',
      explanation:
        'Open Settings → Security → Device admin apps (and Work profile). SimuCheck KE cannot detect every financing lock, carrier restriction, or manufacturer lock.',
      source: manualConfirmations.deviceAdminObserved && manualConfirmations.deviceAdminObserved !== 'Not checked' ? 'User-entered' : 'Not available',
    },
    {
      id: 'play-protect',
      title: 'Play Protect certification (manual check)',
      status:
        manualConfirmations.playProtectCertified === 'Certified'
          ? 'Passed'
          : manualConfirmations.playProtectCertified === 'Uncertified'
          ? 'Warning'
          : 'Not Tested',
      value: manualConfirmations.playProtectCertified ?? 'Not checked',
      explanation:
        'Open Google Play Store → Profile → Settings → About to check Play Protect certification. Uncertified devices may have altered software.',
      source: manualConfirmations.playProtectCertified && manualConfirmations.playProtectCertified !== 'Not checked' ? 'User-entered' : 'Not available',
    },
    {
      id: 'browser-context',
      title: 'App connection security context',
      status: isSecureContext ? 'Passed' : 'Warning',
      value: isSecureContext ? 'HTTPS secure context active' : 'Insecure HTTP context',
      explanation: isSecureContext
        ? 'The inspection page is running over a secure context, which is required for camera and microphone diagnostics.'
        : 'Camera and microphone access may be blocked outside a secure HTTPS connection.',
      source: 'Device API',
    },
  ];

  return checks;
}
