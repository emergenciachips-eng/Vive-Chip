import type { Metadata } from "next";
import ForgotForm from "@/components/ForgotForm";

export const metadata: Metadata = { title: "Recuperar contraseña · Vive Chip", robots: { index: false } };
export default function ForgotPage() { return <ForgotForm />; }
