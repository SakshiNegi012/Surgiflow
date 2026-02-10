def resolve_conflict(surgery1, surgery2):
    """
    Resolve conflict using priority — emergency over elective.
    """
    if surgery1['priority'].lower() == 'emergency' and surgery2['priority'].lower() == 'elective':
        return surgery1
    elif surgery2['priority'].lower() == 'emergency' and surgery1['priority'].lower() == 'elective':
        return surgery2
    else:
        return surgery1
