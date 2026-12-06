import AdminPassword from "../../components/Admin/AdminPassword";

/* A university staff member's own password. */
export default function UniAccount() {
  return (
    <div className="mx-auto w-full max-w-[720px]">
      <h1 className="text-[20px] font-bold text-[#101828]">My account</h1>
      <p className="mb-4 mt-1 text-[14px] text-[#475467]">This is the sign in for the university portal.</p>
      <AdminPassword />
    </div>
  );
}
