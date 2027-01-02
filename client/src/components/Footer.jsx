import { AlertCircle } from "lucide-react";

export default function Footer() {
    return (
        <footer className="mt-auto border-t border-gray-200 bg-white">
            <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-3 px-4 py-5 text-xs text-[#6B7280] sm:flex-row sm:items-center">
                <div className="flex items-start gap-2 sm:items-center">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D93025] sm:mt-0" />
                    <p>
                        <strong>Academic Demonstration Platform:</strong> SafeWatch is not an official
                        emergency reporting service. For immediate emergencies, call local emergency
                        services (<strong>100</strong> / <strong>112</strong>).
                    </p>
                </div>
                <p className="shrink-0">SafeWatch · Real-Time Crime Reporting System</p>
            </div>
        </footer>
    );
}
