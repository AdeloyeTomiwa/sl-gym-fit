import type { PlatformOverview } from '../../../types/platform'
import { Badge, Table, TableContainer } from '../../../components/ui'

type MembersTableProps = {
  members: PlatformOverview['recent_members']
}

export function MembersTable({ members }: MembersTableProps) {
  return (
    <TableContainer className="mt-4">
      <Table>
        <thead className="bg-slate-50/80">
          <tr>
            <th className="px-4 py-3 font-medium text-slate-600">Name</th>
            <th className="px-4 py-3 font-medium text-slate-600">Plan</th>
            <th className="px-4 py-3 font-medium text-slate-600">
              Last Check-in
            </th>
            <th className="px-4 py-3 font-medium text-slate-600">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white/70">
          {members.map((member) => (
            <tr key={member.id}>
              <td className="px-4 py-3 text-slate-900">{member.name}</td>
              <td className="px-4 py-3 text-slate-700">
                {member.plan_name ?? 'No plan'}
              </td>
              <td className="px-4 py-3 text-slate-700">
                {member.last_check_in
                  ? new Date(member.last_check_in).toLocaleString()
                  : 'No visits'}
              </td>
              <td className="px-4 py-3">
                <Badge
                  variant={
                    member.membership_status === 'active'
                      ? 'success'
                      : member.membership_status === 'expired'
                        ? 'warning'
                        : 'neutral'
                  }
                >
                  {member.membership_status}
                </Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </TableContainer>
  )
}
