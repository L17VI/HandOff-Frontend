import { RequestHistory } from '../../../features/requests'
import { IssueDetails } from '../../../features/requests'
import { useState } from 'react'
import { DecisionDialog, formatRequestPeriod, type StaffRequest } from '../../../features/requests'
import { staffStatus } from './status'

interface Props {
  request: StaffRequest
  requests: StaffRequest[]
  admin: boolean
  onUpdate: (request: StaffRequest) => void
}
export function ReviewPage({ request, requests, admin, onUpdate }: Props) {
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const [saved, setSaved] = useState(false)
  const conflicts = requests.filter(
    (other) =>
      other.id !== request.id &&
      ['pending', 'approved', 'issued', 'overdue'].includes(other.status) &&
      other.range.start <= request.range.end &&
      other.range.end >= request.range.start &&
      other.equipmentIds.some((id) => request.equipmentIds.includes(id)),
  )
  const needAdmin = request.ownerApproval && !admin
  const controls = {
    admin,
    request,
    onUpdate: (next: StaffRequest) => {
      onUpdate(next)
      setSaved(true)
    },
  }
  return (
    <div className="staff-page">
      <a
        className="back-link"
        href="#/requests"
      >
        Все заявки
      </a>
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-3xl font-bold">Заявка № {request.id}</h1>
        <span className={'request-status status-' + request.status}>{staffStatus(request)}</span>
      </div>
      {saved && <p role="status">Изменения сохранены.</p>}
      <div className="new-request-grid">
        <div className="grid min-w-0 gap-5">
          <section className="request-panel grid gap-3">
            <h2>{request.applicant}</h2>
            {request.trusted && <p>Доверенный студент</p>}
            <p>
              {request.eventName} / {request.taskName} / {request.location}
            </p>
            <p className="whitespace-pre-line">{request.comment}</p>
          </section>
          <section className="request-panel">
            <h2>Оборудование</h2>
            <ul className="divide-y divide-line">
              {request.items.map((item) => (
                <li
                  className="py-3"
                  key={item.id}
                >
                  <strong>
                    {item.name}, {item.quantity} шт.
                  </strong>
                  <p>
                    {request.units
                      .filter((unit) => unit.modelId === item.id)
                      .map((unit) => unit.number + (unit.storage ? ' / ' + unit.storage : ''))
                      .join(', ')}
                  </p>
                </li>
              ))}
            </ul>
          </section>
          {request.status === 'pending' && (request.queued || conflicts.length > 0) && (
            <section className="request-panel grid gap-3">
              <h2>Пересечения по датам</h2>
              <p>
                На эти даты есть другие заявки на ту же модель. При одобрении сервер проверит
                свободные экземпляры.
              </p>
              {conflicts.map((other) => (
                <a
                  key={other.id}
                  className="underline"
                  href={'#/requests/' + other.id}
                >
                  № {other.id}, {other.applicant}, {formatRequestPeriod(other.range)} (
                  {staffStatus(other)})
                </a>
              ))}
            </section>
          )}
        </div>
        <section className="request-panel grid gap-4">
          <h2>{formatRequestPeriod(request.range)}</h2>
          {request.rejectionReason && <p>Причина отказа: {request.rejectionReason}</p>}
          {request.extension && (
            <>
              <h3 className="font-bold">
                Запрос продления до{' '}
                {formatRequestPeriod({
                  start: request.extension.requestedEnd,
                  end: request.extension.requestedEnd,
                })}
              </h3>
              <p>{request.extension.reason}</p>
            </>
          )}
          {needAdmin && (request.status === 'pending' || request.extension) && (
            <p>Для одобрения нужен администратор.</p>
          )}
          {request.status === 'pending' && (
            <>
              {!needAdmin && (
                <DecisionDialog
                  {...controls}
                  action="approve"
                />
              )}
              <DecisionDialog
                {...controls}
                action="reject"
              />
            </>
          )}
          {request.status === 'approved' &&
            (today >= request.range.start ? (
              <DecisionDialog
                {...controls}
                action="pickup"
              />
            ) : (
              <p>Выдача откроется в день начала бронирования.</p>
            ))}
          {request.extension && (
            <>
              {!needAdmin && (
                <DecisionDialog
                  {...controls}
                  action="extend"
                />
              )}
              <DecisionDialog
                {...controls}
                action="denyExtension"
              />
            </>
          )}
          {request.status === 'approved' && (
            <DecisionDialog
              {...controls}
              action="cancel"
            />
          )}
          {request.status === 'return_pending' && (
            <>
              <p>Сверьте инвентарные номера, комплектность и состояние техники.</p>
              <DecisionDialog
                {...controls}
                action="verify"
              />
              <DecisionDialog
                {...controls}
                action="report"
              />
            </>
          )}
          <details className="request-panel">
            <summary className="cursor-pointer">История заявки</summary>
            <RequestHistory
              requestId={request.id}
              entries={request.history}
            />
          </details>
          {request.incidents.map((issue) => (
            <div
              key={issue.id}
              className="grid gap-2"
            >
              <strong>{request.units.find((unit) => unit.id === issue.unitId)?.number}</strong>
              <IssueDetails issue={issue} />
              {admin ? (
                <DecisionDialog
                  {...controls}
                  action={issue.resolved ? 'reopen' : 'resolve'}
                  issueId={issue.id}
                />
              ) : issue.resolved ? null : (
                <p>Проблему рассматривает администратор.</p>
              )}
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}
