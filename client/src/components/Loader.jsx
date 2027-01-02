export default function Loader({ label = "Loading..." }) {
    return (
        <div className="flex flex-col items-center justify-center gap-3 py-12 text-sm text-[#6B7280]" role="status">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-gray-200 border-t-[#1E3A5F]" />
            <span>{label}</span>
        </div>
    );
}
