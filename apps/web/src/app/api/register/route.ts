import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    requiredFields: [
      "fullName",
      "phone",
      "email",
      "homeBranchId",
      "planId",
      "emergencyContactName",
      "emergencyContactPhone",
      "paymentMethod",
    ],
    supportedPaymentMethods: ["cash", "transfer", "card", "corporate"],
  });
}