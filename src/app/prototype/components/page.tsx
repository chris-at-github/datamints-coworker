import type { Metadata } from "next";
import {
  BanIcon,
  BellIcon,
  CheckIcon,
  CircleAlertIcon,
  ClockIcon,
  HammerIcon,
  KeyRoundIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  SendIcon,
  Trash2Icon,
  WrenchIcon,
  XIcon,
} from "lucide-react";
import { ActionBar, ActionBarNote, ActionBarSpacer } from "@/components/ActionBar/ActionBar";
import { Alert } from "@/components/Alert/Alert";
import { BackLink } from "@/components/BackLink/BackLink";
import { Button } from "@/components/Button";
import type { ButtonVariant } from "@/components/Button/button-class-name";
import { CardList, CardListItem } from "@/components/CardList/CardList";
import { CheckboxField } from "@/components/Checkbox/Checkbox";
import { Choice, ChoiceGroup } from "@/components/Choice/Choice";
import { Collapsible } from "@/components/Collapsible/Collapsible";
import { Composer, ComposerColumns, ComposerGroup, ComposerHeader, ComposerToolbar } from "@/components/Composer/Composer";
import { DataTable, DataTableApp, DataTableCell, DataTableHead, Result } from "@/components/DataTable/DataTable";
import { DetailHeader } from "@/components/DetailHeader/DetailHeader";
import { EmailPreview } from "@/components/EmailPreview/EmailPreview";
import { EmptyState } from "@/components/EmptyState/EmptyState";
import { Field, fieldLabelTagClassName, fieldToggleClassName } from "@/components/Field";
import { FileList, FileListItem } from "@/components/FileList/FileList";
import { Indicator } from "@/components/Indicator/Indicator";
import { ListRow } from "@/components/ListRow/ListRow";
import { ListSection, ListSectionPanel } from "@/components/ListSection/ListSection";
import { Live } from "@/components/Live/Live";
import { Loading } from "@/components/Loading/Loading";
import { MetaList, MetaListItem } from "@/components/MetaList/MetaList";
import { NavigationGroup, NavigationLink } from "@/components/Navigation/Navigation";
import { Notice } from "@/components/Notice/Notice";
import { PageHeader } from "@/components/PageHeader/PageHeader";
import { Panel } from "@/components/Panel/Panel";
import { RecipientList, RecipientListItem } from "@/components/RecipientList/RecipientList";
import { Section, SectionHeading } from "@/components/Section/Section";
import { Segmented } from "@/components/Segmented/Segmented";
import { Status } from "@/components/Status/Status";
import { Tabs } from "@/components/Tabs";
import { Tag } from "@/components/Tag/Tag";
import { Ticket } from "@/components/Ticket/Ticket";
import { TicketNumber } from "@/components/Ticket/TicketNumber";
import { TicketBadge } from "@/components/TicketBadge/TicketBadge";
import { TicketSelect, TicketSelectField } from "@/components/TicketSelect/TicketSelect";
import styles from "../prototype.module.css";
import { DialogDemo } from "./_helpers/DialogDemo";
import { STAGES } from "./_helpers/demo-data";
import { MenuPopoverDemo } from "./_helpers/MenuPopoverDemo";
import { Specimen } from "./_helpers/Specimen";
import { ToastDemo } from "./_helpers/ToastDemo";

export const metadata: Metadata = {
  title: "Components",
};

const VARIANTS: ButtonVariant[] = ["default", "primary", "ghost", "danger"];
const VARIANT_NAMES: Record<ButtonVariant, string> = {
  default: "Default",
  primary: "Primary",
  ghost: "Ghost",
  danger: "Danger",
};

// The same matrix as the component page of the prototypes (docs/design/prototypes/ticket-access.html).
export default function ComponentsPage() {
  return (
    <>
      <PageHeader
        title="Components"
        lede={
          <>
            Building blocks of all areas. Colours only from <code>--theme-*</code>, sizes only from the tokens.
          </>
        }
      />
      <Section isTight>
        <Specimen
          name="Button"
          classes=".button"
          note="Without border. Default grey, Primary for the one main action per area, Ghost for quiet actions, Danger for the confirm step. Modifiers: --small, --icon."
        >
          <div className={styles.matrix}>
            <span />
            {VARIANTS.map((variant) => (
              <span key={variant} className={styles.matrix__head}>
                {VARIANT_NAMES[variant]}
              </span>
            ))}
            <span className={styles.matrix__head}>Normal</span>
            {VARIANTS.map((variant) => (
              <Button key={variant} variant={variant}>
                Grant
              </Button>
            ))}
            <span className={styles.matrix__head}>With icon</span>
            {VARIANTS.map((variant) => (
              <Button key={variant} variant={variant} icon={SendIcon}>
                Send …
              </Button>
            ))}
            <span className={styles.matrix__head}>Icon only</span>
            {VARIANTS.map((variant) => (
              <Button.Icon key={variant} variant={variant} icon={BanIcon} aria-label="Revoke" data-tooltip="Revoke" />
            ))}
            <span className={styles.matrix__head}>Small</span>
            {VARIANTS.map((variant) => (
              <Button key={variant} variant={variant} size="small" icon={CheckIcon}>
                Grant
              </Button>
            ))}
            <span className={styles.matrix__head}>Disabled</span>
            {VARIANTS.map((variant) => (
              <Button key={variant} variant={variant} disabled>
                Save
              </Button>
            ))}
          </div>
          <div className={styles.specimen__row}>
            <Button size="small" icon={CheckIcon}>
              Grant
            </Button>
            <Button.Icon size="small" variant="ghost" icon={XIcon} aria-label="Reject" data-tooltip="Reject" />
            <Button size="small" variant="danger" icon={BanIcon}>
              Revoke?
            </Button>
            <Button size="small" icon={CheckIcon} isLoading>
              Grant
            </Button>
          </div>
          <Button.Split>
            <Button icon={RefreshCwIcon}>Reload</Button>
            <Button.Icon icon={BellIcon} aria-label="Notifications" data-tooltip="Notifications" />
          </Button.Split>
        </Specimen>

        <Specimen
          name="Indicator"
          classes=".indicator"
          note="Counter in navigation, tabs and headings. --primary when something waits for you."
        >
          <div className={styles.specimen__row}>
            <Indicator>3</Indicator>
            <Indicator>12</Indicator>
            <Indicator isPrimary>4</Indicator>
            <Indicator isPrimary>128</Indicator>
          </div>
        </Specimen>

        <Specimen
          name="Tooltip"
          classes="[data-tooltip]"
          note='Replaces the title attribute. Above by default; data-tooltip-position="right" or "bottom"; data-tooltip-align="end" at the right edge. Icon buttons still need aria-label.'
        >
          <div className={`${styles.specimen__row} ${styles["specimen__row--tooltips"]}`}>
            <Button.Icon size="small" icon={BanIcon} aria-label="Revoke access" data-tooltip="Revoke access" />
            <Button
              size="small"
              variant="ghost"
              icon={RefreshCwIcon}
              data-tooltip="Reload recipients, attachments and stages from Odoo"
              data-tooltip-position="bottom"
            >
              Reload
            </Button>
            <TicketBadge type="helpdesk" data-tooltip="Helpdesk ticket" />
            <span>
              Last call{" "}
              <time dateTime="2026-12-03T18:20" data-tooltip="03.12.2026, 18:20">
                4 min ago
              </time>
            </span>
          </div>
        </Specimen>

        <Specimen
          name="Navigation"
          classes=".navigation"
          note="Groups with a label. Below 60rem an icon bar with tooltips; the counter becomes a badge on the icon."
        >
          <Panel>
            <NavigationGroup label="Time">
              <NavigationLink href="/prototype/components" icon={ClockIcon} label="Timesheet" isActive />
            </NavigationGroup>
            <NavigationGroup label="Tickets">
              <NavigationLink href="/prototype/components" icon={HammerIcon} label="Ticket Forge" />
              <NavigationLink
                href="/prototype/components"
                icon={KeyRoundIcon}
                label="Ticket Access"
                count={4}
                isCountPrimary
                countLabel="4 items need you"
              />
            </NavigationGroup>
          </Panel>
        </Specimen>

        <Specimen
          name="Ticket badge"
          classes=".ticket-badge"
          note="Type of the Odoo record. Told apart by icon and letters, since the palette has no extra hues."
        >
          <div className={styles.specimen__row}>
            <TicketBadge type="helpdesk" />
            <TicketBadge type="project" />
          </div>
        </Specimen>

        <Specimen
          name="Status and tag"
          classes=".status, .tag"
          note="Status dots are used on the detail page only. Tags sit in the meta line of the ticket cell."
        >
          <div className={styles.specimen__row}>
            <Status state="pending">Pending</Status>
            <Status state="active">Active</Status>
            <Status state="revoked">Revoked</Status>
          </div>
          <div className={styles.specimen__row}>
            <Tag variant="quiet" icon={RotateCcwIcon}>
              Asked again, revoked earlier
            </Tag>
            <Tag>Default</Tag>
            <Tag variant="primary">Primary</Tag>
          </div>
        </Specimen>

        <Specimen
          name="Ticket cell"
          classes=".ticket"
          note="Badge on the left. Title in bold, orange on hover and focus. Below, flush with the title: number (opens Odoo) | project, then tags and relations."
        >
          <Ticket
            type="helpdesk"
            title="Excel-Export der Seminarteilnehmer bricht ab"
            titleLang="de"
            href="/prototype/components"
            number={<TicketNumber number="5218" href="https://odoo.example.com" label="Open HD 5218 in Odoo (new tab)" />}
            project="Aukom e.V. - Seminarsystem"
            activity={
              <>
                <Live />
                Claude Code · 4 min ago
              </>
            }
          />
          <Ticket
            type="project"
            title="Testfälle für den Export dokumentieren"
            titleLang="de"
            href="/prototype/components"
            number={<TicketNumber number="4479" href="https://odoo.example.com" label="Open PR 4479 in Odoo (new tab)" />}
            project="datamints - INTERN"
            meta={[<Tag key="tag" variant="quiet">Subtask</Tag>]}
          />
          <Ticket type="project" title="Finished entry" number="4480" project="datamints - INTERN" isMuted />
        </Specimen>

        <Specimen
          name="Choice card"
          classes=".choice-group, .choice"
          note="For ambiguous ticket numbers. The selected card gets the same Primary frame as the segmented control."
        >
          <ChoiceGroup aria-label="Ticket 5218">
            <Choice name="demo-choice" value="hd" defaultChecked>
              <Ticket type="helpdesk" title="Excel-Export bricht ab" titleLang="de" number="5218" project="Aukom e.V." size="small" />
            </Choice>
            <Choice name="demo-choice" value="pr">
              <Ticket type="project" title="Export überarbeiten" titleLang="de" number="5218" project="datamints - INTERN" size="small" />
            </Choice>
          </ChoiceGroup>
        </Specimen>

        <Specimen
          name="Segmented control"
          classes=".segmented"
          note="Exactly one option active, marked with a Primary frame."
        >
          <Segmented options={STAGES} defaultValue="progress" aria-label="Stage after sending" />
          <Segmented
            options={[
              { value: "edit", label: "Edit" },
              { value: "preview", label: "Preview" },
            ]}
            defaultValue="edit"
            size="small"
            aria-label="Mode"
          />
        </Specimen>

        <Specimen
          name="Form fields"
          classes=".field, .input, .textarea, .select, .checkbox"
          note="Labels in small caps, hint below in small grey text. Fields without frame, filled with --theme-field. Focus: Primary outline. Invalid: error outline plus small red text."
        >
          {(["muted", "default"] as const).map((theme) => (
            <Panel key={theme} theme={theme}>
              <div className={styles.specimen__fields}>
                <Field>
                  <Field.Label>Title</Field.Label>
                  <Field.Control defaultValue="Testeintrag CP" />
                </Field>
                <Field>
                  <Field.Label>Ticket number</Field.Label>
                  <Field.Hint>For example O-8797</Field.Hint>
                  <Field.Control placeholder="O-8797" />
                </Field>
                <Field>
                  <Field.Label>Message</Field.Label>
                  <Field.Hint>Markdown: paragraphs, lists, bold, links</Field.Hint>
                  <Field.Textarea isCompact rows={4} defaultValue={"Hallo,\n\nanbei die aktualisierte Version."} />
                </Field>
                <Field invalid>
                  <Field.Label>Message</Field.Label>
                  <Field.Textarea isCompact rows={4} defaultValue="# Überschrift" />
                  <Field.Error match>Line 1: headings are not allowed.</Field.Error>
                </Field>
                <Field>
                  <Field.Label>Project</Field.Label>
                  <Field.Select defaultValue="intern">
                    <option value="intern">datamints - INTERN</option>
                    <option value="aukom">Support · AUKOM</option>
                  </Field.Select>
                </Field>
                <Field.Set legend="Options">
                  <CheckboxField defaultChecked>Attach testprotokoll.pdf</CheckboxField>
                  <CheckboxField>Attach export-komplett.zip</CheckboxField>
                </Field.Set>
                <Field disabled>
                  <Field.Label>Requested as</Field.Label>
                  <Field.Control defaultValue="5218" />
                </Field>
                <Field isNarrow>
                  <Field.Label>
                    Number <Tag variant="quiet" className={fieldLabelTagClassName}>Optional</Tag>
                  </Field.Label>
                  <Field.Control defaultValue="8797" />
                </Field>
                <Field>
                  <Field.Header>
                    <Field.Label>Description</Field.Label>
                    <Field.Tools>
                      <Segmented
                        options={[
                          { value: "edit", label: "Edit" },
                          { value: "preview", label: "Preview" },
                        ]}
                        defaultValue="edit"
                        size="small"
                        aria-label="Mode"
                      />
                    </Field.Tools>
                  </Field.Header>
                  <Field.Textarea isCompact rows={3} defaultValue="Der Export bricht nach 500 Zeilen ab." />
                  <CheckboxField className={fieldToggleClassName}>Show original</CheckboxField>
                </Field>
                <Field.Row>
                  <Field>
                    <Field.Label>Start</Field.Label>
                    <Field.Control defaultValue="09:00" />
                  </Field>
                  <Field>
                    <Field.Label>End</Field.Label>
                    <Field.Control defaultValue="10:00" />
                  </Field>
                  <Field>
                    <Field.Label nativeLabel={false} render={<span />}>
                      Time
                    </Field.Label>
                    <Field.Value>01:00</Field.Value>
                  </Field>
                </Field.Row>
                <Field>
                  <Field.Label nativeLabel={false} render={<span />}>
                    Ticket
                  </Field.Label>
                  <TicketSelectField odooHref="https://odoo.example.com" odooLabel="Open PR 4479 in Odoo (new tab)">
                    <TicketSelect
                      ticketType="project"
                      number="4479"
                      title="Metaarbeit Christian Pschorr"
                      context="datamints - INTERN"
                    />
                  </TicketSelectField>
                </Field>
                <Field>
                  <Field.Label nativeLabel={false} render={<span />}>
                    Empty ticket
                  </Field.Label>
                  <TicketSelectField>
                    <TicketSelect />
                  </TicketSelectField>
                </Field>
              </div>
            </Panel>
          ))}
          <div className={styles.specimen__row}>
            <TicketSelect variant="cell" ticketType="project" number="4479" title="Metaarbeit Christian Pschorr" />
            <Field.Select size="small" defaultValue="week" aria-label="Range">
              <option value="week">This week</option>
              <option value="month">This month</option>
            </Field.Select>
          </div>
        </Specimen>

        <Specimen
          name="Meta list"
          classes=".meta-list"
          note="Key facts of one record in a row. Labels in small caps, values below. Separated by rulers, two columns on small screens."
        >
          <MetaList>
            <MetaListItem term="Status">
              <Status state="active">Active</Status>
            </MetaListItem>
            <MetaListItem term="Stage in Odoo">In Bearbeitung</MetaListItem>
            <MetaListItem term="Last communication">
              <Live />
              Today, 18:20
            </MetaListItem>
          </MetaList>
        </Specimen>

        <Specimen
          name="Tabs"
          classes=".tabs"
          note="Filter within a page. Tabs share the full width, the active one is underlined in Primary."
        >
          <Tabs defaultValue="all">
            <Tabs.Toolbar>
              <Tabs.List aria-label="Filter">
                <Tabs.Tab value="all">All</Tabs.Tab>
                <Tabs.Tab value="needs">
                  Needs you <Indicator isPrimary>4</Indicator>
                </Tabs.Tab>
                <Tabs.Tab value="active">
                  Active <Indicator>6</Indicator>
                </Tabs.Tab>
              </Tabs.List>
            </Tabs.Toolbar>
          </Tabs>
        </Specimen>

        <Specimen
          name="Release list"
          classes=".list-section, .card-list, .list-row"
          note="Cards on a muted panel. A parent and its subtasks share one card."
        >
          <ListSection heading="Needs you" count={2} isCountPrimary isTight>
            <ListSectionPanel>
              <CardList>
                <CardListItem>
                  <ListRow
                    main={<Ticket type="helpdesk" title="Excel-Export bricht ab" titleLang="de" href="/prototype/components" number="5218" project="Aukom e.V." size="default" />}
                    actions={
                      <>
                        <Button size="small" variant="primary" icon={CheckIcon}>
                          Grant
                        </Button>
                        <Button.Icon size="small" variant="ghost" icon={XIcon} aria-label="Reject" data-tooltip="Reject" />
                      </>
                    }
                  />
                  <ListRow
                    isChild
                    main={<Ticket type="project" title="Testfälle dokumentieren" titleLang="de" href="/prototype/components" number="4479" project="datamints - INTERN" size="small" />}
                    actions={<Button.Icon size="small" icon={BanIcon} aria-label="Revoke" data-tooltip="Revoke" data-tooltip-align="end" />}
                  />
                </CardListItem>
                <CardListItem>
                  <ListRow
                    main={<Ticket type="project" title="Finished entry" number="4480" project="datamints - INTERN" size="default" isMuted />}
                  />
                </CardListItem>
              </CardList>
              <ActionBar placement="panel">
                <Button variant="primary" icon={SendIcon}>
                  Transfer
                </Button>
                <ActionBarNote>2 selected</ActionBarNote>
              </ActionBar>
            </ListSectionPanel>
          </ListSection>
        </Specimen>

        <Specimen
          name="Collapsible section"
          classes=".collapsible"
          note="For parts of a list that can wait. Muted panel, heading as large as the section heading."
        >
          <Collapsible summary="No activity for more than 24 h" count={1}>
            <CardList>
              <CardListItem>
                <ListRow main={<Ticket type="helpdesk" title="Login schlägt fehl" titleLang="de" number="5101" project="Whisky.de" size="default" />} />
              </CardListItem>
            </CardList>
          </Collapsible>
        </Specimen>

        <Specimen name="Alert and notice" classes=".alert, .notice, .loading" note='Errors with role="alert" right below the action that failed.'>
          <Alert variant="error">Odoo did not respond. Nothing was changed. Try again in a moment.</Alert>
          <Alert variant="warning">
            The selected files have 4.6 MB. Some mail servers reject emails above 3 MB. You can still send.
          </Alert>
          <Notice icon={BellIcon} text="Get a browser notification when Claude Code requests a ticket.">
            <Button size="small" icon={BellIcon}>
              Enable notifications
            </Button>
          </Notice>
          <Loading>Loading recipients …</Loading>
        </Specimen>

        <Specimen name="File list, recipients" classes=".file-list, .recipient-list" note="Data from Odoo, read only except for the selection.">
          <Panel>
            <FileList>
              <FileListItem name="testprotokoll.pdf" size="1.2 MB" date="03.12.2026" checkbox={{ defaultChecked: true }} />
              <FileListItem name="export-komplett.zip" size="5.4 MB" date="02.12.2026" checkbox={{}} isMissing />
              <FileListItem name="screenshot.png" size="320 KB" />
            </FileList>
            <RecipientList>
              <RecipientListItem name="Anna Wenninger" email="anna@example.com" />
              <RecipientListItem name="Support" note="· Odoo inbox only" />
            </RecipientList>
          </Panel>
        </Specimen>

        <Specimen name="Email preview" classes=".email-preview" note="Preview without header line; also for Markdown and raw text.">
          <EmailPreview isCompact bodyLang="de" tabIndex={0} aria-label="Preview">
            <h3>Stand</h3>
            <p>
              Hallo Frau Wenninger, anbei die <strong>aktualisierte</strong> Version.
            </p>
            <ul>
              <li>Export repariert</li>
              <li>Tests ergänzt</li>
            </ul>
          </EmailPreview>
          <EmailPreview
            isCompact
            errors={
              <Field>
                <Field.Error match>Line 1: headings are not allowed.</Field.Error>
                <Field.Hint>Allowed: paragraphs, line breaks, lists, bold, italic and links.</Field.Hint>
              </Field>
            }
          />
        </Specimen>

        <Specimen name="Detail page" classes=".back-link, .detail-header, .section, .panel, .composer, .action-bar">
          <DetailHeader
            back={<BackLink href="/prototype/components">Back to the list</BackLink>}
            ticket={
              <Ticket type="helpdesk" title="Excel-Export bricht ab" titleLang="de" titleAs="h2" number="5218" project="Aukom e.V." size="large" />
            }
            actions={<Button icon={BanIcon}>Revoke</Button>}
          />
          <Panel>
            <ComposerHeader>
              <SectionHeading>Customer message</SectionHeading>
            </ComposerHeader>
            <Composer>
              <ComposerColumns>
                <Field>
                  <Field.Label>Subject</Field.Label>
                  <Field.Control defaultValue="Excel-Export" />
                </Field>
                <Field>
                  <Field.Label>Reply to</Field.Label>
                  <Field.Control defaultValue="anna@example.com" />
                </Field>
              </ComposerColumns>
              <ComposerGroup>
                <ComposerToolbar>
                  <Button size="small" variant="ghost" icon={RefreshCwIcon}>
                    Reload
                  </Button>
                </ComposerToolbar>
                <Field>
                  <Field.Label>Message</Field.Label>
                  <Field.Textarea isCompact rows={3} defaultValue="Hallo," />
                </Field>
              </ComposerGroup>
              <ActionBar>
                <Button variant="primary" icon={SendIcon}>
                  Send …
                </Button>
                <Button disabled>Save</Button>
                <ActionBarNote>Unsaved changes</ActionBarNote>
                <ActionBarSpacer />
                <Button variant="ghost" icon={Trash2Icon}>
                  Discard
                </Button>
              </ActionBar>
            </Composer>
          </Panel>
        </Specimen>

        <Specimen
          name="Dialog"
          classes=".dialog, .dialog--small"
          note="Header white with Close top right (no Cancel), body and footer muted, only the body scrolls. Movable by the header on desktop. Mobile: full screen, small dialogs at the bottom."
        >
          <DialogDemo />
        </Specimen>

        <Specimen name="Menu and popover" classes=".menu, .popover" note="Floating area in the muted theme, without shadow and border.">
          <MenuPopoverDemo />
        </Specimen>

        <Specimen name="Toast" classes=".toast" note="Bottom center in the dark theme, disappears after about 4 s; with an action it stays 7 s.">
          <ToastDemo />
        </Specimen>

        <Specimen name="Empty state" classes=".empty-state">
          <EmptyState>Nothing waiting. Requests from Claude Code appear here.</EmptyState>
        </Specimen>

        <Specimen name="Data table" classes=".data-table" note="Zebra rows instead of lines. Stacks into cards on small screens.">
          <DataTable>
            <thead>
              <tr>
                <DataTableHead>Time</DataTableHead>
                <DataTableHead>Tool</DataTableHead>
                <DataTableHead>Result</DataTableHead>
                <DataTableHead isWide>Details</DataTableHead>
              </tr>
            </thead>
            <tbody>
              <tr>
                <DataTableCell label="Time" isNowrap>
                  Today, 18:13
                </DataTableCell>
                <DataTableCell label="Tool">
                  <code>ticket_access_add_note</code>
                </DataTableCell>
                <DataTableCell label="Result">
                  <Result icon={CheckIcon}>OK</Result>
                </DataTableCell>
                <DataTableCell label="Details">Testfälle dokumentiert</DataTableCell>
              </tr>
              <tr>
                <DataTableCell label="Time" isNowrap>
                  Today, 18:05
                </DataTableCell>
                <DataTableCell label="Tool">
                  <DataTableApp icon={WrenchIcon}>Claude Code</DataTableApp>
                </DataTableCell>
                <DataTableCell label="Result">
                  <Result icon={CircleAlertIcon} isFailed>
                    Failed
                  </Result>
                </DataTableCell>
                <DataTableCell label="Details" isError>
                  export-komplett.zip ist größer als 5 MB.
                </DataTableCell>
              </tr>
            </tbody>
          </DataTable>
        </Specimen>
      </Section>
    </>
  );
}
